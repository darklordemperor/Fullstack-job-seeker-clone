import { Component, effect, inject, input, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { SCREENING_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { ScreeningAnswer } from '../../../domain/screening.model';

@Component({
  selector: 'app-employer-screening-answers',
  standalone: true,
  template: `
    @if (answers().length) {
      <section class="mt-6 border-t pt-5" [attr.aria-label]="language.text('Screening answers', 'คำตอบคำถามคัดกรอง')">
        <h3 class="font-bold">{{ language.text('Screening answers', 'คำตอบคำถามคัดกรอง') }}</h3>
        <ul class="mt-3 space-y-2">
          @for (a of answers(); track a.id) {
            <li class="rounded border p-3 text-xs">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-semibold text-slate-800">{{ a.promptSnapshot }}</span>
                @if (a.matchedKnockout) {
                  <span class="rounded-full bg-red-100 px-2 py-0.5 font-bold text-red-800">{{ language.text('Knockout', 'ตรงเงื่อนไขคัดออก') }}</span>
                }
              </div>
              <p class="mt-1 text-slate-600">{{ a.answer }}</p>
            </li>
          }
        </ul>
      </section>
    }
  `,
})
export class EmployerScreeningAnswersComponent {
  private readonly repo = inject(SCREENING_REPOSITORY, { optional: true });
  protected readonly language = inject(LanguageService);

  readonly applicationId = input.required<string>();
  protected readonly answers = signal<ScreeningAnswer[]>([]);

  constructor() {
    effect(() => {
      const id = this.applicationId();
      if (id && this.repo) void this.load(id);
    });
  }

  private async load(applicationId: string): Promise<void> {
    if (!this.repo) return;
    try {
      this.answers.set(await firstValueFrom(this.repo.employerAnswers(applicationId)));
    } catch {
      this.answers.set([]);
    }
  }
}
