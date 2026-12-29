import { test, expect, api, session } from './fixtures';
import { randomUUID } from 'node:crypto';

for (const viewport of [{ width:1440,height:900 }, { width:390,height:844 }]) {
  test.describe(`withdrawal at ${viewport.width}px`,()=>{
    test.use({viewport});
    test('candidate confirmation preserves history and employer sees withdrawal and cancellation',async({page,request,fixtures})=>{
      const title=`Withdrawal ${randomUUID().slice(0,8)}`;
      const job=await api(request,'POST','/jobs',{title,description:'Withdrawal browser test',location:'Bangkok'},fixtures.employer.tokens);
      await api(request,'PATCH',`/jobs/${job.id}/status`,{status:'ACTIVE'},fixtures.employer.tokens);
      const application=await api(request,'POST','/applications',{jobId:job.id},fixtures.candidate.tokens);
      const start=new Date(Date.now()+86400_000),end=new Date(start.getTime()+3600_000);
      const interview=await api(request,'POST',`/employer/applications/${application.id}/interviews`,{mode:'ONLINE',location:'https://example.com/local-test-meeting',timezone:'Asia/Bangkok',slots:[{startsAt:start.toISOString(),endsAt:end.toISOString()}]},fixtures.employer.tokens);
      await session(page,fixtures.candidate);await page.goto('/job-seeker/my-applications');
      const card=page.locator('article').filter({hasText:title});
      await card.getByRole('button',{name:'Withdraw application',exact:true}).click();
      const confirmation=page.getByRole('group',{name:'Confirm withdrawal',exact:true});
      await expect(confirmation).toContainText('You cannot reapply');
      await confirmation.getByRole('button',{name:'Keep application'}).click();
      await expect(confirmation).toHaveCount(0);
      await expect(card).toContainText('SUBMITTED');
      await card.getByRole('button',{name:'Withdraw application',exact:true}).click();
      await confirmation.getByRole('button',{name:'Confirm withdrawal',exact:true}).click();
      await expect(page.getByRole('status').filter({hasText:'Application withdrawn'})).toBeVisible();
      await expect(card).toContainText('WITHDRAWN');
      await expect(card.getByRole('button',{name:'Withdraw application',exact:true})).toHaveCount(0);
      await card.getByRole('button',{name:'View status history'}).click();
      await expect(card.locator('ol')).toContainText('SUBMITTED');await expect(card.locator('ol')).toContainText('WITHDRAWN');
      const cancelled=await api(request,'GET',`/job-seeker/interviews/${interview.id}`,undefined,fixtures.candidate.tokens);
      expect(cancelled.status).toBe('CANCELLED');
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      await session(page,fixtures.employer);await page.goto(`/employer/applicants/${job.id}?applicationId=${application.id}`);
      await page.getByLabel('Pipeline stage').selectOption('WITHDRAWN');
      await expect(page.getByText('WITHDRAWN',{exact:true}).first()).toBeVisible();
      const inbox=await api(request,'GET','/notifications',undefined,fixtures.employer.tokens);
      expect(inbox.content.some((item:{title:string})=>item.title==='Application withdrawn')).toBe(true);
    });
    test('a rejected request keeps the confirmation open for retry',async({page,request,fixtures})=>{
      const title=`Retry withdrawal ${randomUUID().slice(0,8)}`;
      const job=await api(request,'POST','/jobs',{title,description:'Withdrawal retry test',location:'Bangkok'},fixtures.employer.tokens);
      await api(request,'PATCH',`/jobs/${job.id}/status`,{status:'ACTIVE'},fixtures.employer.tokens);
      const application=await api(request,'POST','/applications',{jobId:job.id},fixtures.candidate.tokens);
      await session(page,fixtures.candidate);await page.goto('/job-seeker/my-applications');
      await page.locator('article').filter({hasText:title}).getByRole('button',{name:'Withdraw application',exact:true}).click();
      await page.route(`**/api/applications/${application.id}/withdraw`,route=>route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({success:false,data:null,message:'Application changed'})}),{times:1});
      const confirmation=page.getByRole('group',{name:'Confirm withdrawal',exact:true});
      await confirmation.getByRole('button',{name:'Confirm withdrawal',exact:true}).click();
      await expect(confirmation.getByRole('alert')).toContainText('latest status');
      await confirmation.getByRole('button',{name:'Confirm withdrawal',exact:true}).click();
      await expect(page.getByRole('status').filter({hasText:'Application withdrawn'})).toBeVisible();
    });
  });
}
