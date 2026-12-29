import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { JOB_TEMPLATE_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { CreateJobTemplatePayload, JobTemplate } from '../../../domain/repositories/job-template.repository.port';

@Component({
  selector: 'app-job-templates-bar',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="card-surface mt-6 p-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p class="text-sm font-bold">{{ language.text('Job templates', 'เทมเพลตประกาศงาน') }}</p>
          <p class="text-xs text-slate-500">{{ language.text('Reuse saved descriptions and salary ranges, or save the current form as a template.', 'นำรายละเอียดและช่วงเงินเดือนที่บันทึกไว้กลับมาใช้ หรือบันทึกฟอร์มนี้เป็นเทมเพลต') }}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          @if (templates().length) {
            <select class="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold" [ngModel]="selectedId()" (ngModelChange)="applySelected($event)">
              <option value="">{{ language.text('Apply a template…', 'เลือกเทมเพลต…') }}</option>
              @for (tpl of templates(); track tpl.id) {
                <option [value]="tpl.id">{{ tpl.name }}</option>
              }
            </select>
            @if (selectedId()) {
              <button type="button" class="text-xs font-semibold text-red-700 underline" [disabled]="busy()" (click)="removeSelected()">
                {{ language.text('Delete', 'ลบ') }}
              </button>
            }
          }
          <input type="text" class="w-40 rounded border border-slate-300 px-2.5 py-1.5 text-xs" [placeholder]="language.text('Template name', 'ชื่อเทมเพลต')" [ngModel]="templateName()" (ngModelChange)="templateName.set($event)" />
          <button type="button" class="rounded bg-slate-800 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50" [disabled]="busy() || !templateName().trim() || !currentDraft().title.trim() || !currentDraft().description.trim()" (click)="saveCurrent()">
            {{ language.text('Save template', 'บันทึกเทมเพลต') }}
          </button>
        </div>
      </div>
      @if (notice()) { <p role="status" class="mt-2 text-xs text-emerald-700">{{ notice() }}</p> }
      @if (error()) { <p role="alert" class="mt-2 text-xs text-red-700">{{ error() }}</p> }
    </section>
  `,
})
export class JobTemplatesBarComponent implements OnInit {
  private readonly repo = inject(JOB_TEMPLATE_REPOSITORY, { optional: true });
  protected readonly language = inject(LanguageService);

  readonly currentDraft = input.required<Omit<CreateJobTemplatePayload, 'name'>>();
  readonly templateApplied = output<JobTemplate>();

  protected readonly templates = signal<JobTemplate[]>([]);
  protected readonly selectedId = signal('');
  protected readonly templateName = signal('');
  protected readonly busy = signal(false);
  protected readonly notice = signal('');
  protected readonly error = signal('');

  ngOnInit(): void {
    void this.load();
  }

  private async load(): Promise<void> {
    if (!this.repo) return;
    try {
      this.templates.set(await firstValueFrom(this.repo.listTemplates()));
    } catch {
      // ignore transient error
    }
  }

  protected applySelected(id: string): void {
    this.selectedId.set(id);
    const tpl = this.templates().find(t => t.id === id);
    if (tpl) {
      this.templateApplied.emit(tpl);
      this.notice.set(this.language.text(`Applied template "${tpl.name}".`, `นำเทมเพลต "${tpl.name}" มาใช้แล้ว`));
    }
  }

  protected async saveCurrent(): Promise<void> {
    if (!this.repo || this.busy()) return;
    this.busy.set(true);
    this.notice.set('');
    this.error.set('');
    try {
      const created = await firstValueFrom(this.repo.createTemplate({
        name: this.templateName().trim(),
        ...this.currentDraft(),
      }));
      this.templates.set([created, ...this.templates()]);
      this.templateName.set('');
      this.notice.set(this.language.text('Template saved.', 'บันทึกเทมเพลตเรียบร้อยแล้ว'));
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : this.language.text('Unable to save template.', 'ไม่สามารถบันทึกเทมเพลตได้'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async removeSelected(): Promise<void> {
    const id = this.selectedId();
    if (!this.repo || !id || this.busy()) return;
    this.busy.set(true);
    this.notice.set('');
    this.error.set('');
    try {
      await firstValueFrom(this.repo.deleteTemplate(id));
      this.templates.set(this.templates().filter(t => t.id !== id));
      this.selectedId.set('');
      this.notice.set(this.language.text('Template deleted.', 'ลบเทมเพลตเรียบร้อยแล้ว'));
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : this.language.text('Unable to delete template.', 'ไม่สามารถลบเทมเพลตได้'));
    } finally {
      this.busy.set(false);
    }
  }
}
