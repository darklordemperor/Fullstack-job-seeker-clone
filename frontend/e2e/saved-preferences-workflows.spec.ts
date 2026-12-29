import { test,expect,api,session } from './fixtures';
import { randomUUID } from 'node:crypto';
import { capturedMail } from './mailpit.helper';

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test.describe(`saved preferences at ${viewport.width}px`,()=>{
    test.use({viewport});
    test('explicit email opt-in, editing and frequency persist and only future matches reach SMTP',async({page,request,fixtures})=>{
      const key=`email-${randomUUID().slice(0,8)}`,email=`saved-${randomUUID()}@example.com`;
      const candidate={email,password:'TestPassword123!',tokens:await api(request,'POST','/auth/register/job-seeker',{email,password:'TestPassword123!',displayName:'Email Candidate'})};
      const verification=await capturedMail(request,email,'Verify your JobsDB email');
      const link=verification.match(/http:\/\/127\.0\.0\.1:4207\/auth\/verify-email#token=[A-Za-z0-9_-]{43}/)?.[0];expect(!!link).toBe(true);
      await session(page,candidate);await page.goto(link!);await page.getByRole('button',{name:'Verify email',exact:true}).click();await expect(page.getByRole('status').filter({hasText:'Email verified'})).toBeVisible();
      await page.goto('/job-seeker/saved-searches');
      await expect(page.getByRole('checkbox',{name:'In-app alerts',exact:true})).not.toBeChecked();await expect(page.getByRole('checkbox',{name:'Email alerts',exact:true})).not.toBeChecked();
      await page.getByLabel('Search name',{exact:true}).fill(key);await page.getByLabel('Keyword',{exact:true}).fill(key);await page.getByRole('button',{name:'Save search',exact:true}).click();
      let card=page.locator('article').filter({hasText:key});await expect(card).toContainText('Alerts off');
      const publish=async(title:string)=>{const job=await api(request,'POST','/jobs',{title,description:'Saved preference browser test',location:'Bangkok'},fixtures.employer.tokens);await api(request,'PATCH',`/jobs/${job.id}/status`,{status:'ACTIVE'},fixtures.employer.tokens);return job;};
      const historical=await publish(key+' historical');
      await card.getByRole('button',{name:/^Edit/}).click();await page.getByLabel('Search name',{exact:true}).fill(key+' edited');
      await page.getByRole('checkbox',{name:'Email alerts',exact:true}).check();await page.getByRole('combobox',{name:'Email frequency',exact:true}).selectOption({label:'Daily (00:00 UTC)'});
      await page.getByRole('button',{name:'Save changes',exact:true}).click();await expect(page.getByRole('status').filter({hasText:'Search updated.'})).toBeVisible();
      await page.reload();card=page.locator('article').filter({hasText:key+' edited'});await expect(card).toContainText('Daily (00:00 UTC)');
      await card.getByRole('button',{name:/^Edit/}).click();await expect(page.getByRole('checkbox',{name:'Email alerts',exact:true})).toBeChecked();await expect(page.getByRole('checkbox',{name:'In-app alerts',exact:true})).not.toBeChecked();
      await page.getByRole('combobox',{name:'Email frequency',exact:true}).selectOption({label:'Immediately'});await page.getByRole('button',{name:'Save changes',exact:true}).click();
      await expect(page.getByRole('status').filter({hasText:'Search updated.'})).toBeVisible();
      const future=await publish(key+' future');const body=await capturedMail(request,email,'JobsDB saved-search job alerts');
      expect(body).toContain(`/jobs/${future.id}`);expect(body).not.toContain(`/jobs/${historical.id}`);expect(body).toContain('/job-seeker/saved-searches');
      const inbox=await api(request,'GET','/notifications',undefined,candidate.tokens);expect(inbox.totalElements).toBe(0);
      await card.getByRole('button',{name:/^Edit/}).click();await expect(page.getByRole('checkbox',{name:'Email alerts',exact:true})).toBeChecked();await page.getByRole('checkbox',{name:'Email alerts',exact:true}).uncheck();await expect(page.getByRole('checkbox',{name:'Email alerts',exact:true})).not.toBeChecked();await page.getByRole('button',{name:'Save changes',exact:true}).click();
      await expect(card).toContainText('Alerts off');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    });
    test('unverified email fails without losing the draft and actual stale edits can be recovered',async({page,request})=>{
      const key=`conflict-${randomUUID().slice(0,8)}`,email=`saved-${randomUUID()}@example.com`;
      const candidate={email,password:'TestPassword123!',tokens:await api(request,'POST','/auth/register/job-seeker',{email,password:'TestPassword123!',displayName:'Editor Candidate'})};
      await session(page,candidate);await page.goto('/job-seeker/saved-searches');
      await page.getByLabel('Search name',{exact:true}).fill(key);await page.getByLabel('Keyword',{exact:true}).fill(key);await page.getByRole('checkbox',{name:'Email alerts',exact:true}).check();
      await page.getByRole('button',{name:'Save search & enable alerts',exact:true}).click();await expect(page.getByRole('alert').filter({hasText:'Verify your account email'}).first()).toBeVisible();
      await expect(page.getByLabel('Search name',{exact:true})).toHaveValue(key);await page.getByRole('checkbox',{name:'Email alerts',exact:true}).uncheck();await page.getByRole('checkbox',{name:'In-app alerts',exact:true}).check();
      await page.getByRole('button',{name:'Save search & enable alerts',exact:true}).click();let card=page.locator('article').filter({hasText:key});await card.getByRole('button',{name:/^Edit/}).click();
      const saved=(await api(request,'GET','/job-seeker/saved-searches',undefined,candidate.tokens)).find((item:{name:string})=>item.name===key);
      await api(request,'PUT',`/job-seeker/saved-searches/${saved.id}`,{search:{name:key+' external',query:key,inAppEnabled:true,emailEnabled:false,emailFrequency:'IMMEDIATE'},expectedVersion:saved.version},candidate.tokens);
      await page.getByLabel('Search name',{exact:true}).fill(key+' wanted');await page.getByRole('button',{name:'Save changes',exact:true}).click();
      await expect(page.getByRole('alert').filter({hasText:'Saved search changed'}).first()).toBeVisible();await expect(page.getByLabel('Search name',{exact:true})).toHaveValue(key+' wanted');
      await page.getByRole('button',{name:'Cancel editing',exact:true}).click();await page.getByRole('button',{name:'Refresh',exact:true}).click();
      card=page.locator('article').filter({hasText:key+' external'});await card.getByRole('button',{name:/^Edit/}).click();await page.getByLabel('Search name',{exact:true}).fill(key+' wanted');await page.getByRole('button',{name:'Save changes',exact:true}).click();
      await expect(page.locator('article').filter({hasText:key+' wanted'})).toBeVisible();
    });
  });
}
