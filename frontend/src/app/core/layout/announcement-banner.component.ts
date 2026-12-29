import { Component, inject, OnInit, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ANNOUNCEMENT_REPOSITORY } from '../di/repository.tokens';
import { AnnouncementView } from '../../domain/repositories/announcement.repository.port';
import { LanguageService } from '../i18n/language.service';

@Component({
  selector: 'app-announcement-banner',
  standalone: true,
  template: `
    @for (item of visibleItems(); track item.id) {
      <div
        role="status"
        class="border-b px-4 py-2.5 text-xs font-semibold"
        [class.bg-blue-50]="item.severity === 'INFO'"
        [class.text-blue-900]="item.severity === 'INFO'"
        [class.border-blue-200]="item.severity === 'INFO'"
        [class.bg-amber-50]="item.severity === 'WARNING'"
        [class.text-amber-950]="item.severity === 'WARNING'"
        [class.border-amber-300]="item.severity === 'WARNING'"
        [class.bg-red-50]="item.severity === 'MAINTENANCE'"
        [class.text-red-900]="item.severity === 'MAINTENANCE'"
        [class.border-red-300]="item.severity === 'MAINTENANCE'">
        <div class="shell flex flex-wrap items-center justify-between gap-2">
          <p><strong>{{ item.title }}:</strong> {{ item.message }}</p>
          <button type="button" class="underline" (click)="dismiss(item.id)">
            {{ language.text('Dismiss', 'ปิด') }}
          </button>
        </div>
      </div>
    }
  `,
})
export class AnnouncementBannerComponent implements OnInit {
  private readonly repo = inject(ANNOUNCEMENT_REPOSITORY, { optional: true });
  protected readonly language = inject(LanguageService);
  private readonly items = signal<AnnouncementView[]>([]);
  private readonly dismissed = signal<Set<string>>(new Set());

  ngOnInit(): void {
    if (!this.repo) return;
    void firstValueFrom(this.repo.listActive())
      .then((list) => this.items.set(list ?? []))
      .catch(() => this.items.set([]));
  }

  protected visibleItems(): AnnouncementView[] {
    const hidden = this.dismissed();
    return this.items().filter((i) => !hidden.has(i.id));
  }

  protected dismiss(id: string): void {
    const next = new Set(this.dismissed());
    next.add(id);
    this.dismissed.set(next);
  }
}
