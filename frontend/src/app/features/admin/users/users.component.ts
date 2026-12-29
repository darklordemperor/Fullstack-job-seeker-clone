import { SystemMessagePipe } from '../../../core/i18n/system-message.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { AuthStore } from '../../../core/auth/auth.store';
import { ADMIN_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { User } from '../../../domain/user.model';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { BanDialogComponent } from './ban-dialog/ban-dialog.component';
import { PaginationComponent } from '../../../shared/ui/pagination/pagination.component';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [SystemMessagePipe,TranslatePipe,FormsModule,BanDialogComponent, PaginationComponent, SkeletonComponent],
  template: `
    <main class="shell py-8">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <h1 class="text-2xl font-bold">{{ ('Users' | t) }}</h1>
        <div class="flex flex-wrap items-end gap-2 text-sm">
          <input type="search" class="rounded-md border border-slate-300 bg-white px-3 py-2" [placeholder]="language.text('Filter by email…', 'ค้นหาตามอีเมล…')" [ngModel]="emailFilter()" (ngModelChange)="emailFilter.set($event)" />
          <select class="rounded-md border border-slate-300 bg-white px-3 py-2" [ngModel]="roleFilter()" (ngModelChange)="roleFilter.set($event)">
            <option value="">{{ language.text('All roles', 'ทุกบทบาท') }}</option>
            <option value="ROLE_JOB_SEEKER">{{ language.text('Job seekers', 'ผู้สมัครงาน') }}</option>
            <option value="ROLE_EMPLOYER">{{ language.text('Employers', 'นายจ้าง') }}</option>
            <option value="ROLE_ADMIN">{{ language.text('Admins', 'ผู้ดูแลระบบ') }}</option>
          </select>
          <select class="rounded-md border border-slate-300 bg-white px-3 py-2" [ngModel]="banFilter()" (ngModelChange)="banFilter.set($event)">
            <option value="ALL">{{ language.text('All statuses', 'ทุกสถานะ') }}</option>
            <option value="ACTIVE">{{ language.text('Active', 'ใช้งานปกติ') }}</option>
            <option value="BANNED">{{ language.text('Banned', 'ถูกระงับ') }}</option>
          </select>
        </div>
      </div>
      @if (error()) { <p class="mt-6 text-red-700" role="alert">{{ (error() | systemMessage) }} <button (click)="loadUsers()" class="underline">{{ ('Retry' | t) }}</button></p> }
      @if (loading()) {
        <p class="sr-only" role="status">{{ ('Loading users…' | t) }}</p>
        <section class="mt-6 card-surface divide-y divide-slate-100">
          @for (row of [1, 2, 3, 4, 5]; track row) {
            <div class="flex flex-col items-start justify-between gap-3 p-5 sm:flex-row sm:items-center">
              <div class="flex-1 space-y-2 w-full">
                <app-skeleton [height]="18" width="46%" />
                <app-skeleton [height]="14" width="22%" />
              </div>
              <app-skeleton [height]="38" width="84px" />
            </div>
          }
        </section>
      } @else {
        @if (!error() && visibleUsers().length === 0) { <p class="mt-6">{{ ('No users on this page.' | t) }}</p> }
        <section class="mt-6 card-surface divide-y divide-slate-100">
          @for (user of visibleUsers(); track user.id) {
            <div class="flex flex-col items-start justify-between gap-3 p-5 sm:flex-row sm:items-center">
              <div class="min-w-0">
                <p class="break-all font-semibold">{{ user.email }}</p>
                <p class="mt-1 text-xs text-slate-500">{{ (user.role | t) }}</p>
              </div>
              <div class="flex shrink-0 items-center gap-3">
                @if (isCurrentUser(user)) {
                  <span class="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#174ea6]">{{ ('Current admin' | t) }}</span>
                } @else if (user.banned) {
                  <button type="button" class="rounded border border-slate-300 px-4 py-2 text-sm font-semibold" (click)="unban(user)">{{ ('Unban' | t) }}</button>
                } @else {
                  <button type="button" class="rounded border border-slate-300 px-4 py-2 text-sm font-semibold" (click)="selected.set(user)">{{ ('Ban' | t) }}</button>
                }
              </div>
            </div>
          }
        </section>
      }
      <app-pagination [page]="page()" [totalPages]="totalPages()" (pageChange)="loadUsers($event)" />
      <app-ban-dialog [open]="!!selected()" (closed)="selected.set(null)" (confirmed)="ban($event)" />
    </main>
  `,
})
export class UsersComponent implements OnInit {
  private readonly repository = inject(ADMIN_REPOSITORY);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthStore);
  protected readonly language = inject(LanguageService);
  protected readonly users = signal<User[]>([]);
  protected readonly emailFilter = signal('');
  protected readonly roleFilter = signal('');
  protected readonly banFilter = signal<'ALL' | 'ACTIVE' | 'BANNED'>('ALL');
  protected readonly visibleUsers = computed(() => {
    const q = this.emailFilter().trim().toLowerCase();
    const role = this.roleFilter();
    const ban = this.banFilter();
    return this.users().filter(u => {
      if (q && !u.email.toLowerCase().includes(q)) return false;
      if (role && u.role !== role) return false;
      if (ban === 'ACTIVE' && u.banned) return false;
      if (ban === 'BANNED' && !u.banned) return false;
      return true;
    });
  });
  protected readonly selected = signal<User | null>(null);
  protected readonly page = signal(0);
  protected readonly totalPages = signal(1);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  private loadSequence = 0;

  ngOnInit(): void {
    void this.loadUsers();
  }

  protected async ban(reason: string): Promise<void> {
    const user = this.selected();
    if (!user) {
      return;
    }
    try {
      await firstValueFrom(this.repository.banUser(user.id, reason));
      this.toast.success('User banned');
      this.selected.set(null);
      await this.loadUsers();
    } catch (error) {
      this.toast.error(error instanceof Error ? error.message : 'Unable to ban user');
    }
  }

  protected async unban(user: User): Promise<void> {
    try {
      await firstValueFrom(this.repository.unbanUser(user.id));
      this.toast.success('User unbanned');
      await this.loadUsers();
    } catch (error) {
      this.toast.error(error instanceof Error ? error.message : 'Unable to unban user');
    }
  }

  protected isCurrentUser(user: User): boolean {
    return user.email === this.auth.user()?.email;
  }

  protected async loadUsers(page = this.page()): Promise<void> {
    const sequence = ++this.loadSequence;
    this.loading.set(true); this.error.set(''); this.users.set([]);
    try {
      const result = await firstValueFrom(this.repository.usersPage(page));
      if (sequence !== this.loadSequence) return;
      this.users.set(result.content); this.page.set(result.page); this.totalPages.set(result.totalPages);
    } catch {
      if (sequence === this.loadSequence) this.error.set('Unable to load users.');
    } finally { if (sequence === this.loadSequence) this.loading.set(false); }
  }
}
