import { Provider } from '@angular/core';
import { AdminAuditRepository } from '../../data/admin-audit.repository';
import { AdminRepository } from '../../data/admin.repository';
import { ADMIN_AUDIT_REPOSITORY, ADMIN_REPOSITORY } from './repository.tokens';

export function provideAdminRepositories(): Provider[] {
  return [
    { provide: ADMIN_AUDIT_REPOSITORY, useExisting: AdminAuditRepository },
    { provide: ADMIN_REPOSITORY, useExisting: AdminRepository },
  ];
}
