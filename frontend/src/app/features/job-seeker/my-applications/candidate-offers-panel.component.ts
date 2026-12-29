import { Component, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { OFFER_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { LocaleDatePipe } from '../../../core/i18n/locale-date.pipe';
import { LocaleNumberPipe } from '../../../core/i18n/locale-number.pipe';
import { JobOffer } from '../../../domain/offer.model';

@Component({
  selector: 'app-candidate-offers-panel',
  standalone: true,
  imports: [FormsModule, LocaleDatePipe, LocaleNumberPipe],
  template: `
    @if (offers().length) {
      <section class="mt-4 rounded-lg border border-blue-200 bg-blue-50/40 p-4" [attr.aria-label]="language.text('Job offers', 'ข้อเสนอจ้างงาน')">
        <h3 class="text-sm font-bold text-blue-900">{{ language.text('Job offers', 'ข้อเสนอจ้างงาน') }}</h3>
        @if (error()) { <p role="alert" class="mt-2 text-xs text-red-800">{{ error() }}</p> }
        @if (notice()) { <p role="status" class="mt-2 text-xs text-emerald-900">{{ notice() }}</p> }
        <ul class="mt-2 space-y-3">
          @for (offer of offers(); track offer.id) {
            <li class="rounded border bg-white p-3 text-xs">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <strong class="text-sm">{{ offer.salaryAmount | localNumber }} {{ offer.currency }}</strong>
                <span class="rounded-full bg-blue-50 px-2 py-0.5 font-semibold text-blue-800">{{ offer.status }}</span>
              </div>
              <p class="mt-1 text-slate-600">{{ language.text('Start:', 'เริ่มงาน:') }} {{ offer.startDate | localDate:'mediumDate' }} · {{ language.text('Expires:', 'หมดอายุ:') }} {{ offer.expiresAt | localDate:'short' }}</p>
              @if (offer.terms) { <p class="mt-1 whitespace-pre-line text-slate-700">{{ offer.terms }}</p> }
              @if (offer.status === 'PENDING') {
                <div class="mt-3 grid gap-2">
                  <input type="text" maxlength="1000" class="rounded border p-2 text-xs" [placeholder]="language.text('Optional note to employer', 'หมายเหตุถึงนายจ้าง (ไม่บังคับ)')" [ngModel]="note()" (ngModelChange)="note.set($event)" />
                  <div class="flex flex-wrap gap-2">
                    <button type="button" class="rounded bg-emerald-700 px-3 py-1.5 font-bold text-white disabled:opacity-50" [disabled]="busy()" (click)="respond(offer.id, true)">{{ language.text('Accept offer', 'ตอบรับข้อเสนอ') }}</button>
                    <button type="button" class="rounded border border-red-300 px-3 py-1.5 font-bold text-red-700 disabled:opacity-50" [disabled]="busy()" (click)="respond(offer.id, false)">{{ language.text('Decline offer', 'ปฏิเสธข้อเสนอ') }}</button>
                  </div>
                </div>
              }
            </li>
          }
        </ul>
      </section>
    }
  `,
})
export class CandidateOffersPanelComponent {
  private readonly repo = inject(OFFER_REPOSITORY, { optional: true });
  protected readonly language = inject(LanguageService);

  readonly applicationId = input.required<string>();
  protected readonly offers = signal<JobOffer[]>([]);
  protected readonly busy = signal(false);
  protected readonly note = signal('');
  protected readonly error = signal('');
  protected readonly notice = signal('');

  constructor() {
    effect(() => {
      const id = this.applicationId();
      if (id && this.repo) void this.load(id);
    });
  }

  private async load(applicationId: string): Promise<void> {
    if (!this.repo) return;
    try {
      this.offers.set(await firstValueFrom(this.repo.listCandidateOffers(applicationId)));
    } catch {
      this.offers.set([]);
    }
  }

  protected async respond(offerId: string, accept: boolean): Promise<void> {
    if (!this.repo || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.notice.set('');
    try {
      await firstValueFrom(this.repo.respondToOffer(offerId, accept, this.note().trim() || undefined));
      this.note.set('');
      this.notice.set(accept
        ? this.language.text('Offer accepted.', 'ตอบรับข้อเสนอเรียบร้อยแล้ว')
        : this.language.text('Offer declined.', 'ปฏิเสธข้อเสนอเรียบร้อยแล้ว'));
      await this.load(this.applicationId());
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : this.language.text('Unable to respond to offer.', 'ไม่สามารถตอบกลับข้อเสนอได้'));
    } finally {
      this.busy.set(false);
    }
  }
}
