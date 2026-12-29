export interface AdminAuditEntry {
  id: string;
  actorUserId: string;
  action: string;
  targetType: string;
  targetId: string;
  reason: string;
  createdAt: string;
}

export interface AdminSystemHealth {
  pendingEmails: number;
  failedEmails: number;
  totalAuditEvents: number;
}
