import { Component, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { SCREENING_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { ScreeningQuestion, ScreeningQuestionKind } from '../../../domain/screening.model';

interface DraftQuestion {
  id?: string;
  prompt: string;
  kind: ScreeningQuestionKind;
  optionsText: string;
  required: boolean;
  knockoutAnswer: string;
}

@Component({
  selector: 'app-screening-questions-editor',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="card-surface mt-6 p-6" [attr.aria-label]="language.text('Screening questions', 'คำถามคัดกรอง')">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-lg font-bold">{{ language.text('Screening questions', 'คำถามคัดกรองเฉพาะตำแหน่ง') }}</h2>
          <p class="mt-1 text-xs text-slate-600">{{ language.text('Add up to 15 optional questions applicants answer with their application.', 'เพิ่มคำถามคัดกรองได้สูงสุด 15 ข้อเพื่อให้ผู้สมัครตอบประกอบใบสมัคร') }}</p>
        </div>
        <button type="button" class="rounded border border-blue-800 px-3 py-2 text-xs font-bold text-blue-800 disabled:opacity-50" [disabled]="questions().length >= 15 || saving()" (click)="addQuestion()">
          {{ language.text('+ Add question', '+ เพิ่มคำถาม') }}
        </button>
      </div>
      @if (error()) { <p role="alert" class="mt-3 rounded bg-red-50 p-3 text-xs text-red-800">{{ error() }}</p> }
      @if (notice()) { <p role="status" class="mt-3 rounded bg-emerald-50 p-3 text-xs text-emerald-900">{{ notice() }}</p> }
      <div class="mt-4 space-y-4">
        @for (q of questions(); track $index) {
          <div class="grid gap-3 rounded-lg border bg-slate-50 p-4">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold text-slate-600">#{{ $index + 1 }}</span>
              <button type="button" class="text-xs font-semibold text-red-700 underline" (click)="removeQuestion($index)">{{ language.text('Remove', 'ลบ') }}</button>
            </div>
            <label class="grid gap-1 text-xs font-semibold">{{ language.text('Question prompt', 'ข้อความคำถาม') }}
              <input type="text" maxlength="500" class="rounded border bg-white p-2 text-sm" [ngModel]="q.prompt" (ngModelChange)="update($index, { prompt: $event })" />
            </label>
            <div class="grid gap-3 sm:grid-cols-3">
              <label class="grid gap-1 text-xs font-semibold">{{ language.text('Answer type', 'ประเภทคำตอบ') }}
                <select class="rounded border bg-white p-2 text-sm" [ngModel]="q.kind" (ngModelChange)="update($index, { kind: $event })">
                  <option value="YES_NO">{{ language.text('Yes / No', 'ใช่ / ไม่ใช่') }}</option>
                  <option value="SINGLE_CHOICE">{{ language.text('Single choice', 'ตัวเลือกเดียว') }}</option>
                  <option value="SHORT_TEXT">{{ language.text('Short text', 'ข้อความสั้น') }}</option>
                </select>
              </label>
              <label class="grid gap-1 text-xs font-semibold">{{ language.text('Knockout answer (optional)', 'คำตอบคัดออก (ไม่บังคับ)') }}
                <input type="text" maxlength="255" class="rounded border bg-white p-2 text-sm" [placeholder]="language.text('e.g. NO', 'เช่น NO')" [ngModel]="q.knockoutAnswer" (ngModelChange)="update($index, { knockoutAnswer: $event })" />
              </label>
              <label class="flex items-center gap-2 pt-5 text-xs font-semibold">
                <input type="checkbox" [checked]="q.required" (change)="update($index, { required: !q.required })" />
                {{ language.text('Required', 'จำเป็นต้องตอบ') }}
              </label>
            </div>
            @if (q.kind === 'SINGLE_CHOICE') {
              <label class="grid gap-1 text-xs font-semibold">{{ language.text('Options (comma-separated)', 'ตัวเลือก (คั่นด้วยจุลภาค)') }}
                <input type="text" class="rounded border bg-white p-2 text-sm" [placeholder]="language.text('Hybrid, Remote, On-site', 'ไฮบริด, รีโมต, ออนไซต์')" [ngModel]="q.optionsText" (ngModelChange)="update($index, { optionsText: $event })" />
              </label>
            }
          </div>
        } @empty {
          <p class="text-xs text-slate-500">{{ language.text('No screening questions configured for this job.', 'ยังไม่ได้ตั้งค่าคำถามคัดกรองสำหรับงานนี้') }}</p>
        }
      </div>
      <div class="mt-4">
        <button type="button" class="rounded-md bg-blue-800 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50" [disabled]="saving()" (click)="saveQuestions()">
          {{ saving() ? language.text('Saving…', 'กำลังบันทึก…') : language.text('Save screening questions', 'บันทึกคำถามคัดกรอง') }}
        </button>
      </div>
    </section>
  `,
})
export class ScreeningQuestionsEditorComponent {
  private readonly repo = inject(SCREENING_REPOSITORY, { optional: true });
  protected readonly language = inject(LanguageService);

  readonly jobId = input.required<string>();
  protected readonly questions = signal<DraftQuestion[]>([]);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly notice = signal('');

  constructor() {
    effect(() => {
      const id = this.jobId();
      if (id && this.repo) void this.load(id);
    });
  }

  private async load(jobId: string): Promise<void> {
    if (!this.repo) return;
    try {
      const list = await firstValueFrom(this.repo.publicQuestions(jobId));
      this.questions.set(list.map(q => ({
        id: q.id,
        prompt: q.prompt,
        kind: q.kind,
        optionsText: (q.options ?? []).join(', '),
        required: q.required,
        knockoutAnswer: q.knockoutAnswer ?? '',
      })));
    } catch {
      this.questions.set([]);
    }
  }

  protected addQuestion(): void {
    this.questions.update(list => [...list, { prompt: '', kind: 'YES_NO', optionsText: '', required: true, knockoutAnswer: '' }]);
  }

  protected removeQuestion(index: number): void {
    this.questions.update(list => list.filter((_, i) => i !== index));
  }

  protected update(index: number, patch: Partial<DraftQuestion>): void {
    this.questions.update(list => list.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  protected async saveQuestions(): Promise<void> {
    if (!this.repo || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.notice.set('');
    try {
      const payload: ScreeningQuestion[] = this.questions().map((q, idx) => ({
        id: q.id,
        position: idx,
        prompt: q.prompt.trim(),
        kind: q.kind,
        options: q.kind === 'SINGLE_CHOICE'
          ? q.optionsText.split(',').map(s => s.trim()).filter(Boolean)
          : [],
        required: q.required,
        knockoutAnswer: q.knockoutAnswer.trim() || null,
      }));
      await firstValueFrom(this.repo.saveQuestions(this.jobId(), payload));
      this.notice.set(this.language.text('Screening questions saved.', 'บันทึกคำถามคัดกรองเรียบร้อยแล้ว'));
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : this.language.text('Unable to save screening questions.', 'ไม่สามารถบันทึกคำถามคัดกรองได้'));
    } finally {
      this.saving.set(false);
    }
  }
}
