import { test, expect, api, session } from './fixtures';
import { randomUUID } from 'node:crypto';

for (const viewport of [{width:1440,height:900},{width:390,height:844}]) {
  test.describe(`company following at ${viewport.width}px`, () => {
    test.use({viewport});
    test('public company, explicit future alerts, own list and unfollow persist',async({page,request,fixtures},testInfo)=>{
      const job=await api(request,'GET',`/jobs/${fixtures.jobId}`);
      const companyUrl=`/companies/${job.employerId}`;
      await page.goto(companyUrl);
      await expect(page.getByRole('heading',{name:job.companyName,exact:true})).toBeVisible();
      await expect(page.getByRole('link',{name:'Sign in to follow',exact:true})).toHaveAttribute('href',/returnUrl=/);
      await session(page,fixtures.candidate); await page.goto(companyUrl);
      const alerts=page.getByRole('checkbox',{name:'Notify me about new company jobs',exact:true});
      await expect(alerts).not.toBeChecked();
      await page.getByRole('button',{name:'Follow company',exact:true}).click();
      await expect(page.getByRole('status').filter({hasText:'Following without job alerts'})).toBeVisible();
      await page.reload();await expect(page.getByRole('heading',{name:'You follow this company',exact:true})).toBeVisible();await expect(alerts).not.toBeChecked();
      const key=`Follow-${randomUUID().slice(0,8)}`;
      const silent=await api(request,'POST','/jobs',{title:key+' silent',description:'No alert before opt in',location:'Bangkok'},fixtures.employer.tokens);
      await api(request,'PATCH',`/jobs/${silent.id}/status`,{status:'ACTIVE'},fixtures.employer.tokens);
      let inbox=await api(request,'GET','/notifications',undefined,fixtures.candidate.tokens);
      expect(inbox.content.some((item:{href:string})=>item.href===`/jobs/${silent.id}`)).toBe(false);
      await alerts.check();await page.getByRole('button',{name:'Save alert preference',exact:true}).click();
      await expect(page.getByRole('status').filter({hasText:'future new jobs'})).toBeVisible();
      const fresh=await api(request,'POST','/jobs',{title:key+' new',description:'New company opportunity',location:'Bangkok'},fixtures.employer.tokens);
      await api(request,'PATCH',`/jobs/${fresh.id}/status`,{status:'ACTIVE'},fixtures.employer.tokens);
      inbox=await api(request,'GET','/notifications',undefined,fixtures.candidate.tokens);
      expect(inbox.content.filter((item:{href:string})=>item.href===`/jobs/${fresh.id}`)).toHaveLength(1);
      await page.goto('/notifications');
      await page.locator(`a[href="/jobs/${fresh.id}"]`).click();await expect(page.getByRole('heading',{name:fresh.title,exact:true})).toBeVisible();
      await page.goto('/job-seeker/following');const card=page.locator('article').filter({hasText:job.companyName});
      await expect(card.getByRole('checkbox',{name:'New job alerts',exact:true})).toBeChecked();
      await card.getByRole('checkbox',{name:'New job alerts',exact:true}).uncheck();await expect(page.getByRole('status').filter({hasText:'Alert preference saved'})).toBeVisible();
      await page.reload();await expect(card.getByRole('checkbox',{name:'New job alerts',exact:true})).not.toBeChecked();
      await page.route('**/api/job-seeker/companies/*/follow',route=>route.request().method()==='PUT'?route.fulfill({status:503,contentType:'application/json',body:'{}'}):route.continue());
      await card.getByRole('checkbox',{name:'New job alerts',exact:true}).click();await expect(page.getByRole('alert')).toContainText('Unable to save alerts');
      await expect(card.getByRole('checkbox',{name:'New job alerts',exact:true})).not.toBeChecked();
      await page.unroute('**/api/job-seeker/companies/*/follow');
      await card.getByRole('button',{name:'Unfollow',exact:true}).click();await expect(page.getByText('No followed companies yet.',{exact:true})).toBeVisible();
      await page.goto(companyUrl);await expect(page.getByRole('button',{name:'Follow company',exact:true})).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      await page.screenshot({path:testInfo.outputPath('company-following.png'),fullPage:true});
    });
    test('directory and public profile recover from failures without enabling unknown follow writes',async({page,fixtures})=>{
      await page.goto('/companies');await expect(page.getByRole('heading',{name:'Explore companies',exact:true})).toBeVisible();
      await page.getByRole('textbox',{name:'Company name or location',exact:true}).fill('NoCompany-'+randomUUID());await page.getByRole('button',{name:'Search',exact:true}).click();
      await expect(page.getByText('No companies match your search.',{exact:true})).toBeVisible();await expect(page).toHaveURL(/q=/);
      await session(page,fixtures.candidate);
      let block=true;await page.route('**/api/job-seeker/companies/*/follow',route=>block?route.fulfill({status:503,contentType:'application/json',body:'{}'}):route.continue());
      const job=await api(page.request,'GET',`/jobs/${fixtures.jobId}`);await page.goto(`/companies/${job.employerId}`);
      await expect(page.getByRole('alert')).toContainText('Unable to load your follow state');await expect(page.getByRole('button',{name:'Follow company',exact:true})).toHaveCount(0);
      block=false;await page.getByRole('button',{name:'Retry',exact:true}).click();await expect(page.getByRole('button',{name:'Follow company',exact:true})).toBeVisible();
    });
  });
}
