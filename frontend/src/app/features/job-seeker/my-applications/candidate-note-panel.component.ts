import { Component, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { APPLICANT_TAG_NOTE_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';

@Component({
  selector: 'app-candidate-note-panel',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="mt-4 rounded-lg border bg-slate-50 p-4" [attr.aria-label]="language.text('Personal note', 'บันทึกส่วนตัว')">
      <h3 class="text-sm font-bold">{{ language.text('Personal note (private)', 'บันทึกส่วนตัว (เห็นเฉพาะคุณ)') }}</h3>
      @if (notice()) { <p role="status" class="mt-1 text-xs text-emerald-900">{{ notice() }}</p> }
      <textarea maxlength="2000" class="mt-2 min-h-20 w-full rounded border bg-white p-2 text-xs" [placeholder]="language.text('Track interview prep or follow-up reminders…', 'จดโน้ตเตรียมสัมภาษณ์หรือสิ่งที่ต้องติดตาม…')" [ngModel]="note()" (ngModelChange)="note.set($event)"></textarea>
      <button type="button" class="mt-2 rounded bg-blue-800 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50" [disabled]="saving()" (click)="save()">
        {{ language.text('Save note', 'บันทึกโน้ต') }}
      </button>
    </section>
  `,
})
export class CandidateNotePanelComponent {
  private readonly repo = inject(APPLICANT_TAG_NOTE_REPOSITORY, { optional: true });
  protected readonly language = inject(LanguageService);

  readonly applicationId = input.required<string>();
  protected readonly note = signal('');
  protected readonly saving = signal(false);
  protected readonly notice = signal('');

  constructor() {
    effect(() => {
      const id = this.applicationId();
      if (id && this.repo) void this.load(id);
    });
  }

  private async load(applicationId: string): Promise<void> {
    if (!this.repo) return;
    try { this.note.set(await firstValueFrom(this.repo.getCandidateNote(applicationId))); } catch { this.note.set(''); }
  }

  protected async save(): Promise<void> {
    if (!this.repo || this.saving()) return;
    this.saving.set(true);
    this.notice.set('');
    try {
      this.note.set(await firstValueFrom(this.repo.saveCandidateNote(this.applicationId(), this.note())));
      this.notice.set(this.language.text('Personal note saved.', 'บันทึกโน้ตส่วนตัวแล้ว'));
    } finally { this.saving.set(false); }
  }
}
