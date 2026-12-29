import { ApplicationStatus } from './application.model';
import { PagedResponse } from './page.model';
export interface ApplicationMessage { id:string;sequence:number;sender:'CANDIDATE'|'EMPLOYER';body:string;createdAt:string; }
export interface MessageThread { applicationId:string;jobId:string;jobTitle:string;companyName:string;candidateName:string;status:ApplicationStatus;canSend:boolean;unreadCount:number;readThroughSequence:number;lastMessageAt:string|null; }
export interface MessageInbox { threads:PagedResponse<MessageThread>;unreadCount:number; }
export interface Conversation { thread:MessageThread;messages:PagedResponse<ApplicationMessage>; }
export interface PendingMessage { id:string;body:string; }
