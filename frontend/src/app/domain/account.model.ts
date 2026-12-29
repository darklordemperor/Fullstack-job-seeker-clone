export interface AccountStatus {
  email: string;
  verified: boolean;
  deliveryState: 'QUEUED' | 'SENDING' | 'SENT' | 'FAILED' | null;
}
