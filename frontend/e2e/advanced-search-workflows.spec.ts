import { test,expect,api,session } from './fixtures';
import { randomUUID } from 'node:crypto';

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test.describe(`advanced search at ${viewport.width}px`,()=>{
    test.use({viewport});
    test('employer arrangement persists and candidate filters survive reload and saved search',async({page,request,fixtures},testInfo)=>{
      const key=`Search-${randomUUID().slice(0,8)}`,title=key+' Remote';
      await session(page,fixtures.employer);await page.goto('/employer/post-job');
      await page.getByLabel('Job title',{exact:true}).fill(title);await page.getByLabel('Location',{exact:true}).fill('Bangkok');
      await page.getByLabel('Description',{exact:true}).fill('A remote full time engineering role.');
      await page.getByRole('combobox',{name:'Employment type',exact:true}).selectOption({label:'Full time'});
      await page.getByRole('combobox',{name:'Work mode',exact:true}).selectOption({label:'Remote'});
      await page.getByLabel('Minimum salary',{exact:true}).fill('50000');await page.getByLabel('Maximum salary',{exact:true}).fill('80000');
      await page.getByLabel('Salary currency',{exact:true}).fill('THB');
      await page.getByRole('button',{name:'Publish job',exact:true}).click();await expect(page.getByRole('status').filter({hasText:'Job published'})).toBeVisible();
      await expect(page).toHaveURL(/\/employer\/jobs\/[a-f0-9-]+\/edit$/);await page.reload();
      await expect(page.getByRole('combobox',{name:'Employment type',exact:true}).locator('option:checked')).toHaveText('Full time');
      await expect(page.getByRole('combobox',{name:'Work mode',exact:true}).locator('option:checked')).toHaveText('Remote');
      const wrong=await api(request,'POST','/jobs',{title:key+' Office',description:'Office only',location:'Bangkok',salaryMin:50000,salaryMax:80000,salaryCurrency:'THB',employmentType:'FULL_TIME',workMode:'ON_SITE'},fixtures.employer.tokens);
      await api(request,'PATCH',`/jobs/${wrong.id}/status`,{status:'ACTIVE'},fixtures.employer.tokens);
      await session(page,fixtures.candidate);await page.goto('/jobs');
      await page.getByLabel('Job keyword',{exact:true}).fill(key);await page.locator('summary').filter({hasText:'More filters'}).click();
      await page.getByRole('combobox',{name:'Employment type',exact:true}).selectOption({label:'Full time'});await page.getByRole('combobox',{name:'Work mode',exact:true}).selectOption({label:'Remote'});
      await page.getByLabel('Minimum salary',{exact:true}).fill('60000');await page.getByLabel('Maximum salary',{exact:true}).fill('70000');await page.getByLabel('Currency',{exact:true}).fill('THB');
      await page.getByRole('combobox',{name:'Sort by',exact:true}).selectOption({label:'Highest minimum salary'});await page.getByRole('button',{name:'Search',exact:true}).click();
      await expect(page).toHaveURL(/employmentType=FULL_TIME/);await expect(page).toHaveURL(/workMode=REMOTE/);await expect(page).toHaveURL(/sort=SALARY_HIGH/);
      await expect(page.getByRole('link',{name:title,exact:true})).toBeVisible();await expect(page.getByRole('link',{name:key+' Office',exact:true})).toHaveCount(0);
      await page.reload();await page.locator('summary').filter({hasText:'More filters'}).click();
      await expect(page.getByLabel('Minimum salary',{exact:true})).toHaveValue('60000');await expect(page.getByRole('combobox',{name:'Work mode',exact:true}).locator('option:checked')).toHaveText('Remote');
      await page.getByRole('link',{name:'Save this search & create alerts',exact:true}).click();
      await expect(page.getByLabel('Keyword',{exact:true})).toHaveValue(key);await expect(page.getByLabel('Minimum salary',{exact:true})).toHaveValue('60000');await expect(page.getByLabel('Maximum salary',{exact:true})).toHaveValue('70000');
      await expect(page.getByRole('combobox',{name:'Employment type',exact:true}).locator('option:checked')).toHaveText('Full time');await expect(page.getByRole('combobox',{name:'Sort by',exact:true}).locator('option:checked')).toHaveText('Highest minimum salary');
      await page.getByLabel('Search name',{exact:true}).fill(key+' saved');await page.getByRole('checkbox',{name:'In-app alerts',exact:true}).check();await page.getByRole('button',{name:'Save search & enable alerts',exact:true}).click();
      const card=page.locator('article').filter({hasText:key+' saved'});await expect(card).toContainText('Remote');await card.getByRole('button',{name:/View matches/}).click();
      await expect(page.getByRole('region',{name:'Matching jobs'}).getByRole('link',{name:title,exact:true})).toBeVisible();
      const future=await api(request,'POST','/jobs',{title:key+' New remote',description:'Future remote publication',location:'Bangkok',salaryMin:65000,salaryMax:75000,salaryCurrency:'THB',employmentType:'FULL_TIME',workMode:'REMOTE'},fixtures.employer.tokens);
      await api(request,'PATCH',`/jobs/${future.id}/status`,{status:'ACTIVE'},fixtures.employer.tokens);
      const inbox=await api(request,'GET','/notifications',undefined,fixtures.candidate.tokens);
      expect(inbox.content.some((item:{href:string})=>item.href===`/jobs/${future.id}`)).toBe(true);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      await page.screenshot({path:testInfo.outputPath('advanced-saved-search.png'),fullPage:true});
    });
    test('invalid URL filters show an error and form validation prevents currency-free salary sorting',async({page})=>{
      let jobsRequests=0;await page.route('**/api/jobs?**',route=>{jobsRequests++;return route.continue();});
      await page.goto('/jobs?workMode=INVALID');await expect(page.getByRole('alert')).toContainText('valid work mode');expect(jobsRequests).toBe(0);
      await page.locator('summary').filter({hasText:'More filters'}).click();await page.getByRole('combobox',{name:'Sort by',exact:true}).selectOption({label:'Highest minimum salary'});
      await page.getByRole('button',{name:'Search',exact:true}).click();await expect(page.getByRole('alert').filter({hasText:'Select a currency'})).toBeVisible();expect(jobsRequests).toBe(0);
      await page.getByLabel('Currency',{exact:true}).fill('THB');await page.getByRole('button',{name:'Search',exact:true}).click();
      await expect(page).toHaveURL(/currency=THB/);await expect(page.getByRole('alert')).toHaveCount(0);
      await page.getByRole('button',{name:'Clear filters',exact:true}).click();await expect(page).toHaveURL(/\/jobs$/);
    });
  });
}
