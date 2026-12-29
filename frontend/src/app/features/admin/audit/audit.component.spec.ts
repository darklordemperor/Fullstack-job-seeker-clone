import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ADMIN_AUDIT_REPOSITORY } from '../../../core/di/repository.tokens';
import { AdminAuditComponent } from './audit.component';

describe('AdminAuditComponent', () => {
  it('loads system health and audit logs', async () => {
    const repo = {
      systemHealth: vi.fn().mockReturnValue(of({ pendingEmails: 3, failedEmails: 1, totalAuditEvents: 12 })),
      auditLogs: vi.fn().mockReturnValue(of({
        content: [{ id: '1', actorUserId: 'a', action: 'BAN_USER', targetType: 'USER', targetId: 'u1', reason: 'Spam', createdAt: '2026-12-29T00:00:00Z' }],
        totalElements: 1, totalPages: 1, page: 0,
      })),
    };
    TestBed.configureTestingModule({
      imports: [AdminAuditComponent],
      providers: [{ provide: ADMIN_AUDIT_REPOSITORY, useValue: repo }],
    });
    const fixture = TestBed.createComponent(AdminAuditComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('BAN_USER');
    expect(fixture.nativeElement.textContent).toContain('Spam');
  });
});
