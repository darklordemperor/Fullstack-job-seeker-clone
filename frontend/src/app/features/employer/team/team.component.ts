import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../../../core/i18n/language.service';
import { LocaleDatePipe } from '../../../core/i18n/locale-date.pipe';
import { EmployerTeamRole } from '../../../domain/employer-team.model';
import { EmployerTeamStore } from './team.store';

@Component({
  selector: 'app-employer-team',
  standalone: true,
  providers: [EmployerTeamStore],
  imports: [FormsModule, RouterLink, LocaleDatePipe],
  template: `
    <main class="shell max-w-4xl py-8">
      <a routerLink="/employer/dashboard" class="text-sm font-semibold text-blue-800">{{ language.text('← Employer dashboard', '← แดชบอร์ดนายจ้าง') }}</a>
      <h1 class="mt-4 text-3xl font-bold">{{ language.text('Hiring team', 'ทีมงานสรรหาบุคลากร') }}</h1>
      <p class="mt-2 text-sm text-slate-600">{{ language.text('Invite recruiters and interviewers to collaborate on jobs, applicants, and interview scorecards.', 'เชิญผู้สรรหาและผู้สัมภาษณ์มาร่วมดูแลประกาศงาน ผู้สมัคร และแบบประเมินสัมภาษณ์') }}</p>

      @if (store.error()) { <p role="alert" class="mt-5 rounded bg-red-50 p-4 text-sm text-red-800">{{ store.error() }}</p> }
      @if (store.notice()) { <p role="status" class="mt-5 rounded bg-emerald-50 p-4 text-sm text-emerald-900">{{ store.notice() }}</p> }

      @if (store.invitations().length) {
        <section class="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5">
          <h2 class="text-sm font-bold text-amber-900">{{ language.text('Pending team invitations', 'คำเชิญเข้าร่วมทีมที่รอตอบรับ') }}</h2>
          <ul class="mt-3 grid gap-3">
            @for (inv of store.invitations(); track inv.id) {
              <li class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-white px-4 py-3 text-sm">
                <div>
                  <p class="font-semibold text-slate-900">{{ inv.role }}</p>
                  <p class="text-xs text-slate-500">{{ language.text('Invited', 'เชิญเมื่อ') }} {{ inv.invitedAt | localDate:'mediumDate' }}</p>
                </div>
                <button type="button" class="rounded-md bg-emerald-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50" [disabled]="store.saving()" (click)="store.accept(inv.id)">
                  {{ language.text('Accept invitation', 'ยอมรับคำเชิญ') }}
                </button>
              </li>
            }
          </ul>
        </section>
      }

      <form class="card-surface mt-6 grid gap-4 p-6 sm:grid-cols-[1fr_auto_auto]" (ngSubmit)="invite()">
        <label class="grid gap-1 text-sm font-semibold">{{ language.text('Colleague email', 'อีเมลสมาชิกในทีม') }}
          <input type="email" name="email" required class="rounded-md border border-slate-300 px-3 py-2.5 text-sm" [placeholder]="language.text('recruiter@company.com', 'recruiter@company.com')" [ngModel]="email()" (ngModelChange)="email.set($event)" />
        </label>
        <label class="grid gap-1 text-sm font-semibold">{{ language.text('Role', 'บทบาท') }}
          <select name="role" class="rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm" [ngModel]="role()" (ngModelChange)="role.set($event)">
            <option value="RECRUITER">{{ language.text('Recruiter', 'ผู้สรรหา (Recruiter)') }}</option>
            <option value="INTERVIEWER">{{ language.text('Interviewer', 'ผู้สัมภาษณ์ (Interviewer)') }}</option>
          </select>
        </label>
        <div class="flex items-end">
          <button type="submit" class="min-h-11 rounded-md bg-blue-800 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50" [disabled]="store.saving() || !email().trim()">
            {{ language.text('Invite member', 'ส่งคำเชิญ') }}
          </button>
        </div>
      </form>

      <section class="card-surface mt-6 p-6">
        <h2 class="text-lg font-bold">{{ language.text('Team members', 'รายชื่อสมาชิกในทีม') }}</h2>
        @if (store.loading()) {
          <p class="mt-4 text-sm text-slate-500">{{ language.text('Loading team…', 'กำลังโหลดข้อมูลทีม…') }}</p>
        } @else {
          <ul class="mt-4 divide-y">
            @for (member of store.members(); track member.id) {
              <li class="flex flex-wrap items-center justify-between gap-4 py-4 text-sm">
                <div>
                  <p class="font-semibold">{{ member.invitedEmail }}</p>
                  <p class="text-xs text-slate-500">{{ member.status }} · {{ language.text('Invited', 'เชิญเมื่อ') }} {{ member.invitedAt | localDate:'mediumDate' }}</p>
                </div>
                <div class="flex flex-wrap items-center gap-3">
                  @if (member.status !== 'REVOKED' && member.role !== 'OWNER') {
                    <select class="rounded border bg-white px-2.5 py-1.5 text-xs font-semibold" [ngModel]="member.role" (ngModelChange)="store.updateRole(member.id, $event)" [disabled]="store.saving()">
                      <option value="RECRUITER">{{ language.text('Recruiter', 'ผู้สรรหา') }}</option>
                      <option value="INTERVIEWER">{{ language.text('Interviewer', 'ผู้สัมภาษณ์') }}</option>
                    </select>
                    <button type="button" class="text-xs font-semibold text-red-700 underline" [disabled]="store.saving()" (click)="store.revoke(member.id)">
                      {{ language.text('Revoke', 'เพิกถอนสิทธิ์') }}
                    </button>
                  } @else {
                    <span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{{ member.role }}</span>
                  }
                </div>
              </li>
            } @empty {
              <li class="py-6 text-center text-sm text-slate-500">{{ language.text('No team members invited yet.', 'ยังไม่มีสมาชิกในทีม') }}</li>
            }
          </ul>
        }
      </section>

      @if (store.workspaces().length) {
        <section class="card-surface mt-6 p-6">
          <h2 class="text-lg font-bold">{{ language.text('Shared company workspaces', 'พื้นที่ทำงานของบริษัทที่เข้าร่วม') }}</h2>
          <p class="mt-1 text-xs text-slate-500">{{ language.text('Switch to a team workspace to inspect its active and draft jobs.', 'เลือกพื้นที่ทำงานของทีมเพื่อดูประกาศงานที่แชร์ร่วมกัน') }}</p>
          <div class="mt-4 flex flex-wrap gap-2">
            @for (ws of store.workspaces(); track ws.id) {
              <button type="button" class="rounded-md border px-3 py-1.5 text-xs font-semibold"
                [class]="store.activeWorkspaceId() === ws.ownerEmployerId ? 'border-blue-700 bg-blue-50 text-blue-900' : 'border-slate-300 text-slate-700'"
                (click)="store.selectWorkspace(ws.ownerEmployerId)">
                {{ ws.role }} · {{ ws.ownerEmployerId.slice(0, 8) }}
              </button>
            }
          </div>
          @if (store.activeWorkspaceId()) {
            <ul class="mt-4 divide-y text-sm">
              @for (job of store.workspaceJobs(); track job.id) {
                <li class="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div>
                    <p class="font-semibold">{{ job.title }}</p>
                    <p class="text-xs text-slate-500">{{ job.status }} · {{ job.location || '—' }}</p>
                  </div>
                  <a [routerLink]="['/jobs', job.id]" class="text-xs font-semibold text-blue-800 underline">{{ language.text('View', 'ดูงาน') }}</a>
                </li>
              } @empty {
                <li class="py-3 text-xs text-slate-500">{{ language.text('No jobs found in this workspace.', 'ยังไม่มีประกาศงานในพื้นที่ทำงานนี้') }}</li>
              }
            </ul>
          }
        </section>
      }
    </main>
  `,
})
export class EmployerTeamComponent implements OnInit {
  protected readonly store = inject(EmployerTeamStore);
  protected readonly language = inject(LanguageService);
  protected readonly email = signal('');
  protected readonly role = signal<Exclude<EmployerTeamRole, 'OWNER'>>('RECRUITER');

  ngOnInit(): void {
    void this.store.load();
  }

  protected async invite(): Promise<void> {
    const ok = await this.store.invite(this.email(), this.role());
    if (ok) this.email.set('');
  }
}
