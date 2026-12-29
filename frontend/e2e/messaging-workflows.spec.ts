import { test, expect, api, session } from './fixtures';
import { randomUUID } from 'node:crypto';
import { APIRequestContext } from '@playwright/test';

type Tokens=NonNullable<Parameters<typeof api>[4]>;
async function conversationFixture(request:APIRequestContext,employer:Tokens){
  const key='Message-'+randomUUID().slice(0,8),email=`message-browser-${randomUUID()}@example.com`,password='TestPassword123!';
  const candidate={email,password,tokens:await api(request,'POST','/auth/register/job-seeker',{email,password,displayName:key})};
  const job=await api(request,'POST','/jobs',{title:key,description:'Conversation browser verification',location:'Bangkok'},employer);
  await api(request,'PATCH',`/jobs/${job.id}/status`,{status:'ACTIVE'},employer);
  const application=await api(request,'POST','/applications',{jobId:job.id},candidate.tokens);
  return {candidate,job,application};
}
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test.describe(`application messaging at ${viewport.width}px`,()=>{
    test.use({viewport});
    test('participants exchange literal text, read explicitly, follow alerts and retain terminal history',async({page,browser,request,fixtures},testInfo)=>{
      const f=await conversationFixture(request,fixtures.employer.tokens),body='สวัสดี ทีมงาน\n<script>window.__messageXss=1</script>';
      const employerUnread=(await api(request,'GET','/employer/messages',undefined,fixtures.employer.tokens)).unreadCount;
      await session(page,f.candidate);await page.goto('/job-seeker/my-applications');
      await page.locator('article').filter({hasText:f.job.title}).getByRole('link',{name:'Messages',exact:true}).click();await expect(page).toHaveURL(new RegExp('applicationId='+f.application.id));
      const panel=page.getByRole('region',{name:'Application conversation',exact:true}),list=panel.getByRole('list',{name:'Messages',exact:true});
      await expect(panel.getByText('No messages yet.',{exact:true})).toBeVisible();await panel.getByRole('textbox',{name:'Message text',exact:true}).fill(body);await panel.getByRole('button',{name:'Send message',exact:true}).click();
      await expect(panel.getByRole('status').filter({hasText:'Message sent.'})).toBeVisible();await expect(list).toContainText(body);await expect(list.locator('script,img')).toHaveCount(0);expect(await page.evaluate(()=>Reflect.get(window,'__messageXss'))).toBeUndefined();
      const context=await browser.newContext({baseURL:'http://127.0.0.1:4207',viewport});
      try{
        const employer=await context.newPage();await session(employer,fixtures.employer);await employer.goto('/notifications');
        await employer.locator(`a[href="/employer/messages?applicationId=${f.application.id}"]`).click();
        const thread=employer.getByRole('region',{name:'Application conversation',exact:true});await expect(thread.getByRole('list',{name:'Messages',exact:true})).toContainText(body);await expect(employer.getByRole('heading',{name:'Unread messages: '+(employerUnread+1),exact:true})).toBeVisible();
        await thread.getByRole('button',{name:'Mark displayed messages read',exact:true}).click();await expect(employer.getByRole('heading',{name:'Unread messages: '+employerUnread,exact:true})).toBeVisible();
        await thread.getByRole('textbox',{name:'Message text',exact:true}).fill('Thanks. Please share your available times.');await thread.getByRole('button',{name:'Send message',exact:true}).click();await expect(thread.getByRole('status').filter({hasText:'Message sent.'})).toBeVisible();
      }finally{await context.close();}
      await page.getByRole('button',{name:'Refresh conversations',exact:true}).click();await expect(list).toContainText('Thanks. Please share your available times.');await expect(page.getByRole('heading',{name:'Unread messages: 1',exact:true})).toBeVisible();
      await panel.getByRole('button',{name:'Mark displayed messages read',exact:true}).click();await expect(page.getByRole('heading',{name:'Unread messages: 0',exact:true})).toBeVisible();
      await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:testInfo.outputPath('application-messaging.png')});
      await panel.getByRole('textbox',{name:'Message text',exact:true}).fill('x'.repeat(2000));await panel.getByRole('button',{name:'Send message',exact:true}).click();await expect(panel.getByRole('status').filter({hasText:'Message sent.'})).toBeVisible();await expect(list).toContainText('x'.repeat(2000));
      await api(request,'POST',`/applications/${f.application.id}/withdraw`,{expectedStatus:'SUBMITTED'},f.candidate.tokens);
      await page.getByRole('button',{name:'Refresh conversations',exact:true}).click();await expect(panel.getByText(/This conversation is read-only/)).toBeVisible();await expect(panel.getByRole('textbox',{name:'Message text',exact:true})).toBeDisabled();await expect(list).toContainText(body);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    });
    test('a lost response and reload retry create one message and logout clears private retry drafts',async({page,request,fixtures})=>{
      const f=await conversationFixture(request,fixtures.employer.tokens);await session(page,f.candidate);await page.goto(`/job-seeker/messages?applicationId=${f.application.id}`);
      let lose=true;const keys:string[]=[];
      await page.route('**/api/job-seeker/applications/*/messages',async route=>{
        if(route.request().method()!=='POST')return route.continue();keys.push(route.request().postDataJSON().clientMessageId);
        if(lose){lose=false;const response=await route.fetch();expect(response.ok()).toBe(true);return route.fulfill({status:503,contentType:'application/json',body:'{}'});}return route.continue();
      });
      const panel=page.getByRole('region',{name:'Application conversation',exact:true});await panel.getByRole('textbox',{name:'Message text',exact:true}).fill('Retry after uncertain delivery');await panel.getByRole('button',{name:'Send message',exact:true}).click();
      await expect(panel.getByRole('alert').filter({hasText:'Delivery is unconfirmed'})).toBeVisible();let actual=await api(request,'GET',`/job-seeker/applications/${f.application.id}/messages`,undefined,f.candidate.tokens);expect(actual.messages.totalElements).toBe(1);
      await page.reload();await expect(panel.getByRole('textbox',{name:'Message text',exact:true})).toHaveValue('Retry after uncertain delivery');await expect(panel.getByRole('textbox',{name:'Message text',exact:true})).toHaveAttribute('readonly','');
      await panel.getByRole('button',{name:'Retry same message',exact:true}).click();await expect(panel.getByRole('status').filter({hasText:'Message sent.'})).toBeVisible();expect(keys).toHaveLength(2);expect(keys[1]).toBe(keys[0]);
      actual=await api(request,'GET',`/job-seeker/applications/${f.application.id}/messages`,undefined,f.candidate.tokens);expect(actual.messages.totalElements).toBe(1);expect(await page.evaluate(()=>Object.keys(sessionStorage).filter(key=>key.startsWith('jobsdb-pending-message:')).length)).toBe(0);
      await page.evaluate(()=>{const original=Storage.prototype.setItem;Reflect.set(window,'restoreDraftStorage',()=>{Storage.prototype.setItem=original;});Storage.prototype.setItem=function(key,value){if(key.startsWith('jobsdb-pending-message:'))throw new Error('Blocked draft storage');return original.call(this,key,value);};});
      lose=true;await panel.getByRole('textbox',{name:'Message text',exact:true}).fill('Retry without browser draft storage');await panel.getByRole('button',{name:'Send message',exact:true}).click();await expect(panel.getByRole('status').filter({hasText:'Browser draft storage is unavailable'})).toBeVisible();
      await panel.getByRole('button',{name:'Retry same message',exact:true}).click();await expect(panel.getByRole('status').filter({hasText:'Message sent.'})).toBeVisible();expect(keys[3]).toBe(keys[2]);
      await page.evaluate(()=>{const restore=Reflect.get(window,'restoreDraftStorage');if(typeof restore==='function')restore();Reflect.deleteProperty(window,'restoreDraftStorage');});
      lose=true;await panel.getByRole('textbox',{name:'Message text',exact:true}).fill('Draft cleared on sign-out');await panel.getByRole('button',{name:'Send message',exact:true}).click();await expect(panel.getByRole('alert').filter({hasText:'Delivery is unconfirmed'})).toBeVisible();
      expect(await page.evaluate(()=>Object.keys(sessionStorage).some(key=>key.startsWith('jobsdb-pending-message:')))).toBe(true);
      await page.getByRole('button',{name:'My account',exact:true}).click();await page.getByRole('button',{name:'Logout',exact:true}).click();await expect(page).toHaveURL(/\/auth\/login$/);expect(await page.evaluate(()=>Object.keys(sessionStorage).some(key=>key.startsWith('jobsdb-pending-message:')))).toBe(false);
    });
    test('older pages preserve later unread messages and unrelated accounts cannot open the thread',async({page,request,fixtures})=>{
      const f=await conversationFixture(request,fixtures.employer.tokens);for(let i=1;i<=24;i++)await api(request,'POST',`/employer/applications/${f.application.id}/messages`,{clientMessageId:randomUUID(),body:'Paging '+String(i).padStart(2,'0')},fixtures.employer.tokens);
      await page.goto('/job-seeker/messages');await expect(page).toHaveURL(/\/auth\/login\?returnUrl=/);
      await session(page,f.candidate);let fail=true;await page.route('**/api/job-seeker/applications/*/messages?**',route=>fail?route.fulfill({status:503,contentType:'application/json',body:'{}'}):route.continue());
      await page.goto(`/job-seeker/messages?applicationId=${f.application.id}`);const panel=page.getByRole('region',{name:'Application conversation',exact:true});await expect(panel.getByRole('alert').filter({hasText:'Unable to load messages'})).toBeVisible();fail=false;await panel.getByRole('button',{name:'Retry messages',exact:true}).click();
      const list=panel.getByRole('list',{name:'Messages',exact:true});await expect(list).toContainText('Paging 24');await expect(list).not.toContainText('Paging 01');
      await panel.getByRole('navigation',{name:'Result pages',exact:true}).getByRole('button',{name:'2',exact:true}).click();await expect(page).toHaveURL(/messagePage=1/);await expect(list).toContainText('Paging 01');await expect(list).not.toContainText('Paging 24');
      await panel.getByRole('button',{name:'Mark displayed messages read',exact:true}).click();await expect(page.getByRole('heading',{name:'Unread messages: 20',exact:true})).toBeVisible();
      const outsider=await request.get(`http://127.0.0.1:8085/api/job-seeker/applications/${f.application.id}/messages`,{headers:{Authorization:'Bearer '+fixtures.candidate.tokens.accessToken}});expect(outsider.status()).toBe(404);
    });
  });
}
