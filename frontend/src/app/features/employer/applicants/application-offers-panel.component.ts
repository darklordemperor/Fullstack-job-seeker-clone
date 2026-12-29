import { Component, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { OFFER_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { LocaleDatePipe } from '../../../core/i18n/locale-date.pipe';
import { LocaleNumberPipe } from '../../../core/i18n/locale-number.pipe';
import { ApplicationStatus } from '../../../domain/application.model';
import { JobOffer } from '../../../domain/offer.model';

@Component({
  selector: 'app-application-offers-panel',
  standalone: true,
  imports: [FormsModule, LocaleDatePipe, LocaleNumberPipe],
  template: `
    <section class="mt-6 border-t pt-5" [attr.aria-label]="language.text('Job offers', 'ข้อเสนอจ้างงาน')">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-bold">{{ language.text('Job offers', 'ข้อเสนอจ้างงาน') }}</h3>
        @if (status() === 'REVIEWING') {
          <button type="button" class="text-sm font-semibold text-blue-800 underline" (click)="showForm.set(!showForm())">
            {{ showForm() ? language.text('Cancel', 'ยกเลิก') : language.text('+ Send offer', '+ ส่งข้อเสนอจ้างงาน') }}
          </button>
        }
      </div>
      @if (error()) { <p role="alert" class="mt-2 rounded bg-red-50 p-2 text-xs text-red-800">{{ error() }}</p> }
      @if (notice()) { <p role="status" class="mt-2 rounded bg-emerald-50 p-2 text-xs text-emerald-900">{{ notice() }}</p> }
      @if (showForm() && status() === 'REVIEWING') {
        <form class="mt-3 grid gap-3 rounded-lg border bg-slate-50 p-4" (ngSubmit)="sendOffer()">
          <div class="grid gap-3 sm:grid-cols-2">
            <label class="grid gap-1 text-xs font-semibold">{{ language.text('Monthly salary', 'เงินเดือนที่เสนอ') }}
              <input type="number" name="salaryAmount" min="1" required class="rounded border bg-white p-2 text-sm" [ngModel]="salaryAmount()" (ngModelChange)="salaryAmount.set(+$event)" />
            </label>
            <label class="grid gap-1 text-xs font-semibold">{{ language.text('Currency', 'สกุลเงิน') }}
              <input type="text" name="currency" maxlength="8" required class="rounded border bg-white p-2 text-sm uppercase" [ngModel]="currency()" (ngModelChange)="currency.set($event)" />
            </label>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <label class="grid gap-1 text-xs font-semibold">{{ language.text('Start date', 'วันเริ่มงาน') }}
              <input type="date" name="startDate" required class="rounded border bg-white p-2 text-sm" [ngModel]="startDate()" (ngModelChange)="startDate.set($event)" />
            </label>
            <label class="grid gap-1 text-xs font-semibold">{{ language.text('Offer expires', 'วันหมดอายุข้อเสนอ') }}
              <input type="datetime-local" name="expiresAt" required class="rounded border bg-white p-2 text-sm" [ngModel]="expiresAt()" (ngModelChange)="expiresAt.set($event)" />
            </label>
          </div>
          <label class="grid gap-1 text-xs font-semibold">{{ language.text('Offer terms (optional)', 'รายละเอียดเพิ่มเติม (ไม่บังคับ)') }}
            <textarea name="terms" maxlength="4000" class="min-h-16 rounded border bg-white p-2 text-sm" [ngModel]="terms()" (ngModelChange)="terms.set($event)"></textarea>
          </label>
          <button type="submit" class="rounded bg-blue-800 px-4 py-2 text-xs font-bold text-white disabled:opacity-50" [disabled]="busy() || !salaryAmount() || !startDate() || !expiresAt()">
            {{ language.text('Send job offer', 'ส่งข้อเสนอจ้างงาน') }}
          </button>
        </form>
      }
      <ul class="mt-3 space-y-2">
        @for (offer of offers(); track offer.id) {
          <li class="rounded border p-3 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <strong>{{ offer.salaryAmount | localNumber }} {{ offer.currency }}</strong>
              <span class="rounded-full bg-slate-100 px-2 py-0.5 font-semibold">{{ offer.status }}</span>
            </div>
            <p class="mt-1 text-slate-600">{{ language.text('Start:', 'เริ่มงาน:') }} {{ offer.startDate | localDate:'mediumDate' }} · {{ language.text('Expires:', 'หมดอายุ:') }} {{ offer.expiresAt | localDate:'short' }}</p>
            @if (offer.terms) { <p class="mt-1 whitespace-pre-line text-slate-700">{{ offer.terms }}</p> }
            @if (offer.candidateNote) { <p class="mt-1 italic text-slate-600">{{ language.text('Candidate note:', 'หมายเหตุผู้สมัคร:') }} {{ offer.candidateNote }}</p> }
            @if (offer.status === 'PENDING') {
              <button type="button" class="mt-2 font-semibold text-red-700 underline" [disabled]="busy()" (click)="withdraw(offer.id)">
                {{ language.text('Withdraw offer', 'ถอนข้อเสนอ') }}
              </button>
            }
          </li>
        } @empty {
          @if (!loading()) { <li class="text-xs text-slate-500">{{ language.text('No offers sent yet.', 'ยังไม่มีข้อเสนอจ้างงาน') }}</li> }
        }
      </ul>
    </section>
  `,
})
export class ApplicationOffersPanelComponent {
  private readonly repo = inject(OFFER_REPOSITORY, { optional: true });
  protected readonly language = inject(LanguageService);

  readonly applicationId = input.required<string>();
  readonly status = input.required<ApplicationStatus>();

  protected readonly offers = signal<JobOffer[]>([]);
  protected readonly loading = signal(false);
  protected readonly busy = signal(false);
  protected readonly showForm = signal(false);
  protected readonly error = signal('');
  protected readonly notice = signal('');

  protected readonly salaryAmount = signal(0);
  protected readonly currency = signal('THB');
  protected readonly startDate = signal('');
  protected readonly expiresAt = signal('');
  protected readonly terms = signal('');

  constructor() {
    effect(() => {
      const id = this.applicationId();
      if (id && this.repo) void this.load(id);
    });
  }

  private async load(applicationId: string): Promise<void> {
    if (!this.repo) return;
    this.loading.set(true);
    this.error.set('');
    try {
      this.offers.set(await firstValueFrom(this.repo.listEmployerOffers(applicationId)));
    } catch {
      this.offers.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  protected async sendOffer(): Promise<void> {
    if (!this.repo || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.notice.set('');
    try {
      const isoExpires = new Date(this.expiresAt()).toISOString();
      await firstValueFrom(this.repo.createOffer(this.applicationId(), {
        salaryAmount: this.salaryAmount(),
        currency: this.currency().trim().toUpperCase(),
        startDate: this.startDate(),
        expiresAt: isoExpires,
        terms: this.terms().trim() || undefined,
      }));
      this.showForm.set(false);
      this.terms.set('');
      this.notice.set(this.language.text('Job offer sent.', 'ส่งข้อเสนอจ้างงานเรียบร้อยแล้ว'));
      await this.load(this.applicationId());
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : this.language.text('Unable to send offer.', 'ไม่สามารถส่งข้อเสนอจ้างงานได้'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async withdraw(offerId: string): Promise<void> {
    if (!this.repo || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await firstValueFrom(this.repo.withdrawOffer(offerId));
      this.notice.set(this.language.text('Offer withdrawn.', 'ถอนข้อเสนอแล้ว'));
      await this.load(this.applicationId());
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : this.language.text('Unable to withdraw offer.', 'ไม่สามารถถอนข้อเสนอได้'));
    } finally {
      this.busy.set(false);
    }
  }
}
