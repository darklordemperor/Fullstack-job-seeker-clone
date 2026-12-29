import { Component, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { APPLICANT_TAG_NOTE_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';

@Component({
  selector: 'app-applicant-tags-panel',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="mt-6 border-t pt-5" [attr.aria-label]="language.text('Private tags', 'แท็กส่วนตัว')">
      <h3 class="font-bold">{{ language.text('Private tags', 'แท็กส่วนตัวของทีม') }}</h3>
      <div class="mt-2 flex flex-wrap gap-2">
        @for (tag of tags(); track tag) {
          <span class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            {{ tag }}
            <button type="button" class="text-slate-500 hover:text-red-700" [attr.aria-label]="language.text('Remove tag', 'ลบแท็ก')" (click)="remove(tag)">×</button>
          </span>
        } @empty {
          <span class="text-xs text-slate-500">{{ language.text('No tags yet.', 'ยังไม่มีแท็ก') }}</span>
        }
      </div>
      <form class="mt-3 flex gap-2" (ngSubmit)="add()">
        <input type="text" name="newTag" maxlength="40" class="flex-1 rounded border px-3 py-1.5 text-xs" [placeholder]="language.text('Add tag (e.g. Strong Java)', 'เพิ่มแท็ก (เช่น Strong Java)')" [ngModel]="draft()" (ngModelChange)="draft.set($event)" />
        <button type="submit" class="rounded bg-slate-800 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50" [disabled]="busy() || !draft().trim()">{{ language.text('Add', 'เพิ่ม') }}</button>
      </form>
    </section>
  `,
})
export class ApplicantTagsPanelComponent {
  private readonly repo = inject(APPLICANT_TAG_NOTE_REPOSITORY, { optional: true });
  protected readonly language = inject(LanguageService);

  readonly applicationId = input.required<string>();
  protected readonly tags = signal<string[]>([]);
  protected readonly draft = signal('');
  protected readonly busy = signal(false);

  constructor() {
    effect(() => {
      const id = this.applicationId();
      if (id && this.repo) void this.load(id);
    });
  }

  private async load(applicationId: string): Promise<void> {
    if (!this.repo) return;
    try { this.tags.set(await firstValueFrom(this.repo.listTags(applicationId))); } catch { this.tags.set([]); }
  }

  protected async add(): Promise<void> {
    if (!this.repo || !this.draft().trim() || this.busy()) return;
    this.busy.set(true);
    try {
      this.tags.set(await firstValueFrom(this.repo.addTag(this.applicationId(), this.draft().trim())));
      this.draft.set('');
    } finally { this.busy.set(false); }
  }

  protected async remove(tag: string): Promise<void> {
    if (!this.repo || this.busy()) return;
    this.busy.set(true);
    try { this.tags.set(await firstValueFrom(this.repo.removeTag(this.applicationId(), tag))); } finally { this.busy.set(false); }
  }
}
