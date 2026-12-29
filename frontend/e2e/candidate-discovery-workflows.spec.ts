import { test, expect, api, session } from './fixtures';
import { randomUUID } from 'node:crypto';

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test.describe(`candidate discovery at ${viewport.width}px`,()=>{
    test.use({viewport});
    test('candidate consent grants only safe fields and revocation removes stale employer access',async({page,request,fixtures,browser},testInfo)=>{
      const key='Discover-'+randomUUID().slice(0,8),email=`discover-${randomUUID()}@example.com`,password='TestPassword123!';
      const candidate={email,password,tokens:await api(request,'POST','/auth/register/job-seeker',{email,password,displayName:key})};
      await api(request,'PUT','/job-seeker/profile',{fullName:key,location:'Bangkok',phone:'0812345678',summary:'Build reliable web products',resumeUrl:'https://private.example/resume.pdf',skills:[{name:'Java%_'},{name:'SQL'}],workExperiences:[],educations:[],languages:[],licenses:[]},candidate.tokens);
      let results=await api(request,'GET',`/employer/candidates?q=${key}`,undefined,fixtures.employer.tokens);expect(results.content).toHaveLength(0);
      await session(page,candidate);await page.goto('/job-seeker/settings');
      const consent=page.getByRole('checkbox',{name:'Allow employers to discover my profile',exact:true});await expect(consent).not.toBeChecked();
      await page.getByRole('textbox',{name:'Display name',exact:true}).fill(key);await page.getByRole('textbox',{name:'Contact email',exact:true}).fill('private-contact@example.com');
      await consent.check();await page.getByRole('button',{name:'Save settings',exact:true}).click();await expect(page.getByRole('status').filter({hasText:'Employer discovery is enabled'})).toBeVisible();
      await session(page,fixtures.employer);await page.goto('/employer/candidates');
      await page.getByRole('textbox',{name:'Name or keyword',exact:true}).fill(key);await page.getByRole('textbox',{name:'Candidate location',exact:true}).fill('bang');await page.getByRole('textbox',{name:'Skill',exact:true}).fill('Java%_');
      await page.getByRole('button',{name:'Search candidates',exact:true}).click();await expect(page).toHaveURL(/skill=Java%25_/);
      const region=page.getByRole('region',{name:'Candidate results',exact:true}),card=region.locator('article').filter({hasText:key});
      await expect(card.getByRole('heading',{name:key,exact:true})).toBeVisible();await expect(card).toContainText('Java%_');
      await page.reload();await expect(page.getByRole('textbox',{name:'Skill',exact:true})).toHaveValue('Java%_');await expect(card).toBeVisible();
      results=await api(request,'GET',`/employer/candidates?q=${key}`,undefined,fixtures.employer.tokens);
      expect(Object.keys(results.content[0]).sort()).toEqual(['id','displayName','location','summary','skills'].sort());
      expect(JSON.stringify(results)).not.toContain('private-contact');expect(JSON.stringify(results)).not.toContain('0812345678');expect(JSON.stringify(results)).not.toContain('private.example');
      await card.getByRole('button',{name:'View discovery profile',exact:true}).click();await expect(page.getByRole('region',{name:'Discovery profile',exact:true})).toContainText('Build reliable web products');
      await page.screenshot({path:testInfo.outputPath('candidate-discovery.png'),fullPage:true});
      await page.evaluate(()=>window.scrollTo(0,0));
      await expect.poll(()=>page.locator('header').first().evaluate(element=>Math.round(element.getBoundingClientRect().top))).toBe(0);
      await page.screenshot({path:testInfo.outputPath('candidate-discovery-viewport.png')});
      const other=await browser.newContext({baseURL:'http://127.0.0.1:4207',viewport});
      try{
        const own=await other.newPage();await session(own,candidate);await own.goto('/job-seeker/settings');const toggle=own.getByRole('checkbox',{name:'Allow employers to discover my profile',exact:true});await expect(toggle).toBeChecked();await toggle.uncheck();await own.getByRole('button',{name:'Save settings',exact:true}).click();await expect(own.getByRole('status').filter({hasText:'hidden from employer discovery'})).toBeVisible();
      }finally{await other.close();}
      await card.getByRole('button',{name:'View discovery profile',exact:true}).click();await expect(page.getByRole('alert').filter({hasText:'no longer available'})).toBeVisible();await expect(page.getByRole('region',{name:'Discovery profile',exact:true})).toHaveCount(0);await expect(card).toHaveCount(0);
      await page.getByRole('button',{name:'Refresh results',exact:true}).click();await expect(page.getByText('No discoverable candidates match these filters.',{exact:true})).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    });
    test('role guard and failed searches recover without sample candidates',async({page,fixtures})=>{
      await page.goto('/employer/candidates');await expect(page).toHaveURL(/\/auth\/login\?returnUrl=/);
      await session(page,fixtures.candidate);await page.goto('/employer/candidates');await expect(page).toHaveURL(/\/auth\/login/);
      await session(page,fixtures.employer);let fail=true;await page.route('**/api/employer/candidates?**',route=>fail?route.fulfill({status:503,contentType:'application/json',body:'{}'}):route.continue());
      await page.goto('/employer/candidates?q=NoCandidate-'+randomUUID());await expect(page.getByRole('alert').filter({hasText:'Unable to search candidates'})).toBeVisible();
      await expect(page.locator('article')).toHaveCount(0);fail=false;await page.getByRole('button',{name:'Retry',exact:true}).click();await expect(page.getByText('No discoverable candidates match these filters.',{exact:true})).toBeVisible();
      await page.goto('/employer/candidates?q='+'x'.repeat(151));await expect(page.getByRole('alert')).toContainText('too long');
    });
  });
}
