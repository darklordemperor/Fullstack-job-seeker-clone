import { test, expect, api, session } from './fixtures';
import { randomUUID } from 'node:crypto';

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test.describe(`recommendations at ${viewport.width}px`,()=>{
    test.use({viewport});
    test('explicit preference yields reasons and scores, with save/apply and current-profile refresh',async({page,request,fixtures},testInfo)=>{
      const key='Reco-'+randomUUID().slice(0,8),location='Location-'+key,email=`rec-browser-${randomUUID()}@example.com`,password='TestPassword123!';
      const candidate={email,password,tokens:await api(request,'POST','/auth/register/job-seeker',{email,password,displayName:key})};
      await api(request,'PUT','/job-seeker/profile',{fullName:key,location,expectedSalaryMin:1000,expectedSalaryMax:2000,salaryCurrency:'XTS',skills:[{name:key+'Java'},{name:key+'SQL'}],workExperiences:[],educations:[],languages:[],licenses:[]},candidate.tokens);
      const create=async(title:string,currency:string,active=true)=>{const job=await api(request,'POST','/jobs',{title,description:'Explainable opportunity',location,salaryMin:2000,salaryMax:3000,salaryCurrency:currency},fixtures.employer.tokens);if(active)await api(request,'PATCH',`/jobs/${job.id}/status`,{status:'ACTIVE'},fixtures.employer.tokens);return job;};
      const full=await create(key+'Java '+key+'SQL Full','XTS'),other=await create(key+'Java Currency','USD'),closed=await create(key+'Java Closed','XTS'),draft=await create(key+'Java Draft','XTS',false);
      await api(request,'PATCH',`/jobs/${closed.id}/status`,{status:'CLOSED'},fixtures.employer.tokens);
      await session(page,candidate);await page.goto('/job-seeker/recommendations');await expect(page.getByRole('heading',{name:'Recommendations are off',exact:true})).toBeVisible();
      await page.getByRole('link',{name:'Open recommendation settings',exact:true}).click();
      const choice=page.getByRole('checkbox',{name:'Show personalized job recommendations',exact:true});await expect(choice).not.toBeChecked();
      await page.getByRole('textbox',{name:'Display name',exact:true}).fill(key);await choice.check();await page.getByRole('button',{name:'Save settings',exact:true}).click();await expect(page.getByRole('status').filter({hasText:'Settings saved.'})).toBeVisible();
      await page.getByRole('link',{name:'View recommended jobs',exact:true}).click();
      const card=page.locator('article').filter({has:page.getByRole('link',{name:full.title,exact:true})}),currencyCard=page.locator('article').filter({has:page.getByRole('link',{name:other.title,exact:true})});
      await expect(card).toContainText('Rule score 70/100');await expect(card).toContainText('Your skill keywords');await expect(card).toContainText('Job location matches');await expect(card).toContainText('Advertised salary overlaps');
      await expect(currencyCard).toContainText('Rule score 35/100');await expect(currencyCard).not.toContainText('Advertised salary overlaps');await expect(page.getByRole('link',{name:closed.title,exact:true})).toHaveCount(0);await expect(page.getByRole('link',{name:draft.title,exact:true})).toHaveCount(0);
      await page.reload();await expect(card).toContainText('Rule score 70/100');
      await card.getByRole('button',{name:'Save job',exact:true}).click();await expect(card.getByRole('button',{name:'Remove saved job',exact:true})).toBeVisible();
      await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:testInfo.outputPath('recommendations-viewport.png')});
      await card.getByRole('button',{name:'Apply now',exact:true}).click();await expect(card.getByRole('button',{name:'Already applied',exact:true})).toBeDisabled();
      await page.getByRole('button',{name:'Refresh recommendations',exact:true}).click();await expect(page.getByRole('link',{name:full.title,exact:true})).toHaveCount(0);await expect(currencyCard).toBeVisible();
      await api(request,'PUT','/job-seeker/profile',{fullName:key,location:'',skills:[{name:'Unmatched-'+randomUUID()}],workExperiences:[],educations:[],languages:[],licenses:[]},candidate.tokens);
      await page.getByRole('button',{name:'Refresh recommendations',exact:true}).click();await expect(page.getByRole('heading',{name:'No matching open jobs right now',exact:true})).toBeVisible();
      await page.getByRole('link',{name:'Recommendation preferences',exact:true}).click();await expect(choice).toBeChecked();await choice.uncheck();await page.getByRole('button',{name:'Save settings',exact:true}).click();await expect(page.getByRole('status').filter({hasText:'Settings saved.'})).toBeVisible();
      await page.getByRole('link',{name:'View recommended jobs',exact:true}).click();await expect(page.getByRole('heading',{name:'Recommendations are off',exact:true})).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    });
    test('guards the private route and distinguishes cold-start and failed requests',async({page,request,fixtures})=>{
      await page.goto('/job-seeker/recommendations');await expect(page).toHaveURL(/\/auth\/login\?returnUrl=/);
      await session(page,fixtures.employer);await page.goto('/job-seeker/recommendations');await expect(page).toHaveURL(/\/auth\/login/);
      const email=`rec-cold-${randomUUID()}@example.com`,password='TestPassword123!',candidate={email,password,tokens:await api(request,'POST','/auth/register/job-seeker',{email,password,displayName:'Cold start'})};
      await api(request,'PUT','/job-seeker/settings',{displayName:'Cold start',contactEmail:email,discoverable:false,recommendations:true},candidate.tokens);await session(page,candidate);
      let fail=true;await page.route('**/api/job-seeker/recommendations?**',route=>fail?route.fulfill({status:503,contentType:'application/json',body:'{}'}):route.continue());
      await page.goto('/job-seeker/recommendations');await expect(page.getByRole('alert').filter({hasText:'Unable to load recommended jobs'})).toBeVisible();await expect(page.locator('article')).toHaveCount(0);
      fail=false;await page.getByRole('button',{name:'Retry',exact:true}).click();await expect(page.getByRole('heading',{name:'Add matching information first',exact:true})).toBeVisible();
      await expect(page.getByRole('link',{name:'Update my profile',exact:true})).toHaveAttribute('href','/job-seeker/profile');
    });
  });
}
