export type ScreeningQuestionKind = 'YES_NO' | 'SINGLE_CHOICE' | 'SHORT_TEXT';

export interface ScreeningQuestion {
  id?: string;
  jobId?: string;
  position?: number;
  prompt: string;
  kind: ScreeningQuestionKind;
  options: string[];
  required: boolean;
  knockoutAnswer?: string | null;
}

export interface ScreeningAnswer {
  id: string;
  applicationId: string;
  questionId: string;
  promptSnapshot: string;
  answer: string;
  matchedKnockout: boolean;
  createdAt: string;
}
