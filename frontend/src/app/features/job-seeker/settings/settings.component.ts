import { SystemMessagePipe } from '../../../core/i18n/system-message.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { JOB_SEEKER_REPOSITORY } from '../../../core/di/repository.tokens';
import { SeekerSettings } from '../../../domain/hiring.model';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { LanguageService } from '../../../core/i18n/language.service';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';

@Component({
  selector: 'app-job-seeker-settings', standalone: true, imports: [SystemMessagePipe,TranslatePipe,FormsModule,RouterLink,SkeletonComponent],
  template: `
    <main class="shell max-w-3xl py-8">
      <h1 class="text-3xl font-bold">{{ language.text('Profile settings','ตั้งค่าโปรไฟล์') }}</h1><p class="mt-2 text-sm text-slate-600">{{ language.text('Manage your contact details and discovery preferences.','จัดการข้อมูลติดต่อและความยินยอมให้ค้นพบโปรไฟล์') }}</p>
      @if (error()) { <p role="alert" class="mt-5 rounded bg-red-50 p-4 text-red-800">{{ (error() | systemMessage) }} <button class="underline" (click)="load()">{{ ('Retry' | t) }}</button></p> }
      @if (loading()) {
        <p role="status" class="sr-only">{{ ('Loading settings…' | t) }}</p>
        <section class="card-surface mt-6 grid gap-5 p-6">
          <div class="space-y-2">
            <app-skeleton [height]="16" width="28%" />
            <app-skeleton [height]="44" width="100%" />
          </div>
          <div class="space-y-2">
            <app-skeleton [height]="16" width="32%" />
            <app-skeleton [height]="44" width="100%" />
          </div>
          <div class="border-t pt-4 space-y-2">
            <app-skeleton [height]="20" width="64%" />
            <app-skeleton [height]="14" width="92%" />
          </div>
          <div class="border-t pt-4 space-y-2">
            <app-skeleton [height]="20" width="58%" />
            <app-skeleton [height]="14" width="88%" />
          </div>
          <app-skeleton [height]="44" width="152px" rounded="lg" />
        </section>
      }
      @else if (settings(); as current) {
        <form #form="ngForm" class="card-surface mt-6 grid gap-5 p-6" (ngSubmit)="save()">
          <label class="grid gap-2 text-sm font-semibold">{{ language.text('Display name','ชื่อที่ใช้แสดง') }}<input name="displayName" required maxlength="160" [disabled]="saving()" class="h-11 rounded border px-3" [(ngModel)]="current.displayName"></label>
          <label class="grid gap-2 text-sm font-semibold">{{ language.text('Contact email','อีเมลติดต่อ') }}<input name="contactEmail" type="email" email required maxlength="320" [disabled]="saving()" class="h-11 rounded border px-3" [(ngModel)]="current.contactEmail"></label>
          <p class="text-xs text-slate-500">{{ language.text('Your contact email does not change your sign-in email.','อีเมลติดต่อไม่เปลี่ยนอีเมลที่ใช้เข้าสู่ระบบ') }}</p>
          <label class="flex items-center justify-between gap-4 border-t pt-4 text-sm font-semibold">{{ language.text('Allow employers to discover my profile','อนุญาตให้นายจ้างค้นพบโปรไฟล์ของฉัน') }}<input name="discoverable" type="checkbox" [disabled]="saving()" [(ngModel)]="current.discoverable"></label>
          <p class="text-xs leading-6 text-slate-600">{{ language.text('After saving, employers can see your display name (or profile name), location, summary and skill names. Contact details, private résumés and other profile history stay private. Check your summary before sharing it. Turn this off and save to remove discovery access immediately.','เมื่อบันทึก นายจ้างจะเห็นชื่อที่ใช้แสดง (หรือชื่อในโปรไฟล์) สถานที่ บทสรุป และชื่อทักษะ โดยไม่เปิดเผยข้อมูลติดต่อ résumé ส่วนตัว หรือประวัติอื่น โปรดตรวจบทสรุปก่อนเปิดให้ค้นพบ ปิดตัวเลือกและบันทึกเพื่อถอนการเข้าถึงทันที') }}</p>
          <label class="flex items-center justify-between gap-4 border-t pt-4 text-sm font-semibold">{{ language.text('Show personalized job recommendations','แสดงงานแนะนำเฉพาะบุคคล') }}<input name="recommendations" type="checkbox" [disabled]="saving()" [(ngModel)]="current.recommendations"></label>
          <p class="text-xs leading-6 text-slate-500">{{ language.text('Changes apply after saving. Recommendations use your saved skills, location and expected salary and appear in the app only. This does not make your profile discoverable or send email.','การเปลี่ยนแปลงมีผลเมื่อบันทึก คำแนะนำใช้ทักษะ สถานที่ และเงินเดือนที่คาดหวังที่บันทึกไว้ และแสดงในแอปเท่านั้น ไม่เปิดโปรไฟล์ให้ค้นพบและไม่ส่งอีเมล') }}</p>
          <a routerLink="/job-seeker/recommendations" class="inline-flex min-h-11 items-center text-sm font-semibold text-blue-800 underline">{{ language.text('View recommended jobs','ดูงานแนะนำ') }}</a>
          <button [disabled]="saving() || form.invalid" class="w-fit rounded bg-blue-800 px-5 py-3 font-bold text-white disabled:opacity-50">{{ saving() ? language.text('Saving…','กำลังบันทึก…') : language.text('Save settings','บันทึกการตั้งค่า') }}</button>
          @if(notice()){<p role="status" class="text-sm text-emerald-800">{{ (notice() | t) }}</p>}
        </form>
      }
    </main>`,
})
export class JobSeekerSettingsComponent implements OnInit {
  private readonly repo = inject(JOB_SEEKER_REPOSITORY);
  private readonly toast = inject(ToastService);
  protected readonly language = inject(LanguageService);
  protected readonly notice = signal('');
  protected readonly settings = signal<SeekerSettings | null>(null);
  protected readonly error = signal('');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  ngOnInit(): void { void this.load(); }
  protected async load(): Promise<void> {
    this.loading.set(true); this.error.set('');
    try { this.settings.set(await firstValueFrom(this.repo.settings())); }
    catch { this.error.set('Unable to load settings.'); }
    finally { this.loading.set(false); }
  }
  protected async save(): Promise<void> {
    const value = this.settings(); if (!value || this.saving()) return;
    this.saving.set(true);this.error.set('');this.notice.set('');
    try { const saved=await firstValueFrom(this.repo.saveSettings({...value}));this.settings.set(saved);this.notice.set(saved.discoverable?this.language.text('Settings saved. Employer discovery is enabled.','บันทึกแล้ว เปิดให้นายจ้างค้นพบโปรไฟล์'):this.language.text('Settings saved. Your profile is hidden from employer discovery.','บันทึกแล้ว โปรไฟล์ถูกซ่อนจากการค้นหาของนายจ้าง'));this.toast.success(this.language.text('Settings saved','บันทึกการตั้งค่าแล้ว')); }
    catch { this.error.set(this.language.text('Unable to save settings. Your previous discovery choice still applies. Please retry.','บันทึกการตั้งค่าไม่สำเร็จ ยังคงใช้ความยินยอมที่บันทึกไว้ก่อนหน้า กรุณาลองใหม่')); }
    finally { this.saving.set(false); }
  }
}
