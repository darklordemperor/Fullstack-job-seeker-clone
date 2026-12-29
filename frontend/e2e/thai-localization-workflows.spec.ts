import { Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { test, expect, api, session } from './fixtures';

async function language(page:Page,target:'TH'|'EN') {
  await page.locator('button[aria-controls="language-options"]').click();
  await page.locator('#language-options button').filter({hasText:target==='TH'?'ภาษาไทย':'English'}).click();
  await expect(page.locator('html')).toHaveAttribute('lang',target==='TH'?'th':'en');
}
async function screen(page:Page,path:string,expected:RegExp) {
  await page.goto(path);await expect(page.locator('html')).toHaveAttribute('lang','th');
  await expect(page.locator('main')).toContainText(expected);
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
}

for(const viewport of [{width:1440,height:900},{width:390,height:844}]) {
  test.describe(`Thai localization at ${viewport.width}px`,()=>{
    test.use({viewport});
    test('public routes, validation, saved preference and reversible search drafts',async({page,fixtures},testInfo)=>{
      await page.goto('/');await language(page,'TH');await expect(page.getByRole('heading',{level:1})).toContainText('งาน');
      const query='Keep English คำค้น';await page.locator('input[name="keyword"]').fill(query);
      await language(page,'EN');await expect(page.locator('input[name="keyword"]')).toHaveValue(query);
      await language(page,'TH');await page.reload();await expect(page.locator('html')).toHaveAttribute('lang','th');
      for(const path of ['/jobs','/companies','/auth/login','/auth/register-job-seeker','/auth/register-employer','/auth/forgot-password','/auth/reset-password','/auth/verify-email']) {
        await page.goto(path);await expect(page.locator('html')).toHaveAttribute('lang','th');await expect(page.locator('main')).toContainText(/[ก-๙]/);
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path).toBe(true);
      }
      await screen(page,`/jobs/${fixtures.jobId}`,/รายละเอียด|งาน/);const job=await api(page.request,'GET',`/jobs/${fixtures.jobId}`);
      await expect(page.getByRole('heading',{name:job.title,exact:true})).toBeVisible();
      await screen(page,`/companies/${job.employerId}`,/บริษัท|ติดตาม/);await expect(page.getByRole('heading',{name:job.companyName,exact:true})).toBeVisible();
      await page.goto('/auth/login');await page.getByRole('button',{name:'เข้าสู่ระบบ',exact:true}).click();
      await expect(page.getByRole('alert')).toContainText('อีเมล');
      await page.screenshot({path:testInfo.outputPath('thai-login.png'),fullPage:true});
      await language(page,'EN');await expect(page.getByRole('alert')).toContainText('Enter a valid email');
      await page.reload();await expect(page.locator('html')).toHaveAttribute('lang','en');
    });
    test('candidate pages, saved-search validation and messages retain user-authored text',async({page,fixtures},testInfo)=>{
      await session(page,fixtures.candidate);await page.addInitScript(()=>localStorage.setItem('jobsdb-language','TH'));
      for(const [path,text]of [
        ['/job-seeker/profile',/QA Candidate/],['/job-seeker/resumes',/เรซูเม่|ประวัติ/],['/job-seeker/my-applications',/ใบสมัคร/],
        ['/job-seeker/saved-jobs',/งานที่บันทึก/],['/job-seeker/settings',/ตั้งค่า/],['/job-seeker/recommendations',/งานแนะนำ/],
        ['/job-seeker/following',/บริษัท/],['/job-seeker/interviews',/สัมภาษณ์/],['/account/security',/ความปลอดภัย/],['/notifications',/แจ้งเตือน/],
      ] as const)await screen(page,path,text);
      await screen(page,'/job-seeker/saved-searches',/การค้นหา/);
      const name='Do not translate '+randomUUID().slice(0,8);await page.locator('input[name="name"]').fill(name);await page.locator('input[name="query"]').fill(name);
      await page.locator('input[name="inAppEnabled"]').check();await page.locator('input[name="currency"]').fill('THB');
      await page.locator('input[name="salaryMin"]').fill('90000');await page.locator('input[name="salaryMax"]').fill('50000');
      await page.getByRole('button',{name:'บันทึกการค้นหาและเปิดแจ้งเตือน',exact:true}).click();await expect(page.getByRole('alert')).toContainText('เงินเดือนขั้นต่ำ');
      await language(page,'EN');await expect(page.getByRole('alert')).toContainText('Minimum salary');await expect(page.locator('input[name="name"]')).toHaveValue(name);
      await language(page,'TH');await page.locator('input[name="salaryMax"]').fill('100000');await page.getByRole('button',{name:'บันทึกการค้นหาและเปิดแจ้งเตือน',exact:true}).click();
      await expect(page.getByRole('status').filter({hasText:'บันทึกการค้นหาแล้ว'})).toBeVisible();await expect(page.getByRole('heading',{name,exact:true})).toBeVisible();
      await screen(page,`/job-seeker/messages?applicationId=${fixtures.applicationId}`,/ข้อความเกี่ยวกับใบสมัคร/);
      const body='Keep English & ภาษาไทย '+randomUUID().slice(0,8);await page.getByRole('textbox',{name:'ข้อความที่ต้องการส่ง',exact:true}).fill(body);
      await page.getByRole('button',{name:'ส่งข้อความ',exact:true}).click();await expect(page.getByRole('status').filter({hasText:'ส่งข้อความแล้ว'})).toBeVisible();await expect(page.getByText(body,{exact:true})).toBeVisible();
      await language(page,'EN');await expect(page.getByRole('status').filter({hasText:'Message sent.'})).toBeVisible();await expect(page.getByText(body,{exact:true})).toBeVisible();
      await language(page,'TH');await page.screenshot({path:testInfo.outputPath('thai-candidate-messages.png'),fullPage:true});
    });
    test('employer routes and publishing use translated labels with stable API values',async({page,fixtures},testInfo)=>{
      await session(page,fixtures.employer);await page.addInitScript(()=>localStorage.setItem('jobsdb-language','TH'));
      for(const [path,text]of [
        ['/employer/dashboard',/นายจ้าง/],['/employer/manage-jobs',/จัดการ/],['/employer/analytics',/การรับสมัคร|การจ้างงาน/],
        ['/employer/settings',/บริษัท/],['/employer/candidates',/ผู้สมัคร/],['/employer/interviews',/สัมภาษณ์/],
        [`/employer/messages?applicationId=${fixtures.applicationId}`,/ข้อความเกี่ยวกับใบสมัคร/],
      ] as const)await screen(page,path,text);
      await screen(page,`/employer/applicants/${fixtures.jobId}?applicationId=${fixtures.applicationId}`,/ผู้สมัคร/);
      await expect(page.locator('select[name="nextStatus"] option[value="REVIEWING"]')).toHaveText('กำลังพิจารณา');
      await page.screenshot({path:testInfo.outputPath('thai-employer-applicants.png'),fullPage:true});
      await screen(page,'/employer/post-job',/ประกาศงาน/);await page.getByRole('button',{name:'บันทึกฉบับร่าง',exact:true}).click();await expect(page.getByRole('alert')).toContainText('ชื่อตำแหน่ง');
      const title='English role ภาษาไทย '+randomUUID().slice(0,8);await page.locator('#job-title').fill(title);await page.locator('#job-description').fill('Preserve this employer-authored description รายละเอียดงาน');
      await page.getByRole('button',{name:'เผยแพร่งาน',exact:true}).click();await expect(page.getByRole('status')).toContainText('เผยแพร่งาน');
      await expect(page).toHaveURL(/\/employer\/jobs\/[^/]+\/edit/);const id=page.url().split('/').at(-2)!;
      const job=await api(page.request,'GET',`/jobs/${id}`);expect(job.title).toBe(title);expect(job.status).toBe('ACTIVE');
      await language(page,'EN');await expect(page.getByRole('status')).toContainText('Job published for job seekers');await expect(page.locator('#job-title')).toHaveValue(title);
      const application=await api(page.request,'POST','/applications',{jobId:id},fixtures.candidate.tokens);
      const start=new Date(Date.now()+7*86400000),end=new Date(start.getTime()+3600000);
      const interview=await api(page.request,'POST',`/employer/applications/${application.id}/interviews`,{mode:'ONLINE',location:'https://example.com/Thai-English',timezone:'Asia/Bangkok',slots:[{startsAt:start.toISOString(),endsAt:end.toISOString()}]},fixtures.employer.tokens);
      await language(page,'TH');await screen(page,`/employer/interviews?interviewId=${interview.id}`,/รอการตอบรับ/);
      await expect(page.locator('main')).toContainText(String(start.getFullYear()+543));
      await screen(page,`/employer/interviews/${interview.id}/scorecard`,/ผลประเมิน|แบบประเมิน/);
      await page.getByRole('combobox',{name:'ทักษะทางเทคนิค',exact:true}).selectOption({label:'4 / 5'});await page.getByRole('combobox',{name:'การสื่อสาร',exact:true}).selectOption({label:'3 / 5'});await page.getByRole('combobox',{name:'การแก้ปัญหา',exact:true}).selectOption({label:'5 / 5'});
      await page.locator('textarea[name="strengths"]').fill('Preserve private feedback ความเห็นส่วนตัว');await page.locator('select[name="recommendation"]').selectOption('HIRE');
      await page.getByRole('button',{name:'บันทึกฉบับร่าง',exact:true}).click();await expect(page.getByRole('status').filter({hasText:'บันทึกฉบับร่างส่วนตัวแล้ว'})).toBeVisible();
      await expect(page.getByRole('button',{name:'ดูประวัติการแก้ไขผลประเมิน 1',exact:true})).toBeVisible();
      await page.screenshot({path:testInfo.outputPath('thai-scorecard.png'),fullPage:true});
      await language(page,'EN');await expect(page.getByRole('status').filter({hasText:'Draft saved privately.'})).toBeVisible();await expect(page.locator('textarea[name="strengths"]')).toHaveValue('Preserve private feedback ความเห็นส่วนตัว');
    });
    test('admin pages and moderation dialogs translate while preserving account identity',async({page,fixtures},testInfo)=>{
      await session(page,fixtures.admin);await page.addInitScript(()=>localStorage.setItem('jobsdb-language','TH'));
      for(const [path,text]of [['/admin/dashboard',/ผู้ดูแล/],['/admin/users',/ผู้ใช้/],['/admin/applications',/ใบสมัคร/],['/admin/jobs',/งาน/]] as const)await screen(page,path,text);
      await page.screenshot({path:testInfo.outputPath('thai-admin-jobs.png'),fullPage:true});
      await page.goto('/admin/users');const ban=page.getByRole('button',{name:'ระงับบัญชี',exact:true}).first();await ban.click();
      const dialog=page.getByRole('dialog');await expect(dialog).toHaveAccessibleName('ระงับบัญชีผู้ใช้');await expect(dialog.locator('textarea')).toHaveAttribute('placeholder','เหตุผล');
      await dialog.getByRole('button',{name:'ปิดกล่องโต้ตอบ',exact:true}).click();await language(page,'EN');await page.getByRole('button',{name:'Ban',exact:true}).first().click();
      await expect(dialog).toHaveAccessibleName('Ban user');await dialog.getByRole('button',{name:'Close dialog',exact:true}).click();
    });
    test('blocked preference storage falls back to English and allows a temporary Thai session',async({page})=>{
      await page.addInitScript(()=>{const read=Storage.prototype.getItem,write=Storage.prototype.setItem;Storage.prototype.getItem=function(key){if(key==='jobsdb-language')throw Error('blocked');return read.call(this,key);};Storage.prototype.setItem=function(key,value){if(key==='jobsdb-language')throw Error('blocked');return write.call(this,key,value);};});
      await page.goto('/auth/login');await expect(page.locator('html')).toHaveAttribute('lang','en');await language(page,'TH');await expect(page.getByRole('heading',{level:1})).toHaveText('เข้าสู่ระบบ');
      await page.reload();await expect(page.locator('html')).toHaveAttribute('lang','en');
    });
  });
}
