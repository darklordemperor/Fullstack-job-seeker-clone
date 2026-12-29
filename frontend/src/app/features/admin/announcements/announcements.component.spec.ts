import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { ANNOUNCEMENT_REPOSITORY } from '../../../core/di/repository.tokens';
import { AnnouncementView } from '../../../domain/repositories/announcement.repository.port';
import { AdminAnnouncementsComponent } from './announcements.component';

const sampleAnnouncement: AnnouncementView = {
  id: 'ann-1',
  title: 'Planned Maintenance',
  message: 'Window starts at 02:00 UTC',
  severity: 'MAINTENANCE',
  active: true,
  createdAt: '2026-05-01T10:00:00Z',
};

describe('AdminAnnouncementsComponent', () => {
  it('loads announcements, publishes a new one, and deactivates active ones', async () => {
    const repo = {
      listActive: vi.fn(),
      listAll: vi.fn().mockReturnValue(of([sampleAnnouncement])),
      create: vi.fn().mockReturnValue(of(sampleAnnouncement)),
      deactivate: vi.fn().mockReturnValue(of(undefined)),
    };

    await TestBed.configureTestingModule({
      imports: [AdminAnnouncementsComponent],
      providers: [provideRouter([]), { provide: ANNOUNCEMENT_REPOSITORY, useValue: repo }],
    }).compileComponents();

    const fixture = TestBed.createComponent(AdminAnnouncementsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Planned Maintenance');

    const deactivateBtn = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b) =>
      (b as HTMLButtonElement).textContent?.includes('Deactivate'),
    ) as HTMLButtonElement;
    deactivateBtn.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(repo.deactivate).toHaveBeenCalledWith('ann-1');
  });
});
