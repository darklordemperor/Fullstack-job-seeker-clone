import { Component, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { SCREENING_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { ScreeningAnswer, ScreeningQuestion } from '../../../domain/screening.model';

@Component({
  selector: 'app-candidate-screening-panel',
  standalone: true,
  imports: [FormsModule],
  template: `
    @if (questions().length || answers().length) {
      <section class="mt-4 rounded-lg border bg-slate-50 p-4" [attr.aria-label]="language.text('Screening questions', 'คำถามคัดกรอง')">
        <h3 class="text-sm font-bold">{{ language.text('Screening questions', 'คำถามคัดกรอง') }}</h3>
        @if (error()) { <p role="alert" class="mt-2 text-xs text-red-800">{{ error() }}</p> }
        @if (notice()) { <p role="status" class="mt-2 text-xs text-emerald-900">{{ notice() }}</p> }
        @if (answers().length) {
          <dl class="mt-2 space-y-2 text-xs">
            @for (a of answers(); track a.id) {
              <div>
                <dt class="font-semibold text-slate-700">{{ a.promptSnapshot }}</dt>
                <dd class="text-slate-600">{{ a.answer }}</dd>
              </div>
            }
          </dl>
        } @else if (questions().length) {
          <form class="mt-3 grid gap-3" (ngSubmit)="submit()">
            @for (q of questions(); track q.id ?? $index) {
              <label class="grid gap-1 text-xs font-semibold">
                <span>{{ q.prompt }} @if (q.required) { <span class="text-red-600">*</span> }</span>
                @if (q.kind === 'YES_NO') {
                  <select class="rounded border bg-white p-2 text-xs" [required]="q.required" [ngModel]="draft()[q.id ?? ''] ?? ''" (ngModelChange)="setAnswer(q.id ?? '', $event)" [name]="'sq-' + $index">
                    <option value="">{{ language.text('Select…', 'เลือก…') }}</option>
                    <option value="YES">{{ language.text('Yes', 'ใช่') }}</option>
                    <option value="NO">{{ language.text('No', 'ไม่ใช่') }}</option>
                  </select>
                } @else if (q.kind === 'SINGLE_CHOICE') {
                  <select class="rounded border bg-white p-2 text-xs" [required]="q.required" [ngModel]="draft()[q.id ?? ''] ?? ''" (ngModelChange)="setAnswer(q.id ?? '', $event)" [name]="'sq-' + $index">
                    <option value="">{{ language.text('Select…', 'เลือก…') }}</option>
                    @for (opt of q.options; track opt) { <option [value]="opt">{{ opt }}</option> }
                  </select>
                } @else {
                  <input type="text" maxlength="1000" class="rounded border bg-white p-2 text-xs" [required]="q.required" [ngModel]="draft()[q.id ?? ''] ?? ''" (ngModelChange)="setAnswer(q.id ?? '', $event)" [name]="'sq-' + $index" />
                }
              </label>
            }
            <button type="submit" class="w-fit rounded bg-blue-800 px-4 py-2 text-xs font-bold text-white disabled:opacity-50" [disabled]="saving()">
              {{ language.text('Submit screening answers', 'ส่งคำตอบคัดกรอง') }}
            </button>
          </form>
        }
      </section>
    }
  `,
})
export class CandidateScreeningPanelComponent {
  private readonly repo = inject(SCREENING_REPOSITORY, { optional: true });
  protected readonly language = inject(LanguageService);

  readonly applicationId = input.required<string>();
  readonly jobId = input.required<string>();

  protected readonly questions = signal<ScreeningQuestion[]>([]);
  protected readonly answers = signal<ScreeningAnswer[]>([]);
  protected readonly draft = signal<Record<string, string>>({});
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly notice = signal('');

  constructor() {
    effect(() => {
      const appId = this.applicationId();
      const jobId = this.jobId();
      if (appId && jobId && this.repo) void this.load(appId, jobId);
    });
  }

  private async load(applicationId: string, jobId: string): Promise<void> {
    if (!this.repo) return;
    try {
      const [qs, ans] = await Promise.all([
        firstValueFrom(this.repo.publicQuestions(jobId)),
        firstValueFrom(this.repo.candidateAnswers(applicationId)),
      ]);
      this.questions.set(qs);
      this.answers.set(ans);
    } catch {
      this.questions.set([]);
      this.answers.set([]);
    }
  }

  protected setAnswer(questionId: string, value: string): void {
    this.draft.update(curr => ({ ...curr, [questionId]: value }));
  }

  protected async submit(): Promise<void> {
    if (!this.repo || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.notice.set('');
    try {
      const saved = await firstValueFrom(this.repo.submitAnswers(this.applicationId(), this.draft()));
      this.answers.set(saved);
      this.notice.set(this.language.text('Screening answers submitted.', 'ส่งคำตอบคัดกรองเรียบร้อยแล้ว'));
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : this.language.text('Unable to submit answers.', 'ไม่สามารถส่งคำตอบได้'));
    } finally {
      this.saving.set(false);
    }
  }
}
