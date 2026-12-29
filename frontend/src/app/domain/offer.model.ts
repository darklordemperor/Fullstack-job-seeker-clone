export type OfferStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN' | 'EXPIRED';

export interface JobOffer {
  id: string;
  applicationId: string;
  salaryAmount: number;
  currency: string;
  startDate: string;
  expiresAt: string;
  terms: string | null;
  status: OfferStatus;
  candidateNote: string | null;
  createdAt: string;
  respondedAt: string | null;
}

export interface CreateOfferInput {
  salaryAmount: number;
  currency: string;
  startDate: string;
  expiresAt: string;
  terms?: string;
}
