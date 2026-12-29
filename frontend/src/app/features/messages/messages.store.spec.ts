import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { MESSAGING_REPOSITORY } from '../../core/di/repository.tokens';
import { LanguageService } from '../../core/i18n/language.service';
import { pendingMessage } from '../../core/messaging/pending-message.storage';
import { ApplicationMessage, Conversation, MessageInbox } from '../../domain/messaging.model';
import { MessagesStore } from './messages.store';

const app='11111111-1111-4111-8111-111111111111';
const message:ApplicationMessage={id:'m',sequence:3,sender:'EMPLOYER',body:'Reply',createdAt:'2026-12-01T00:00:00Z'};
const conversation:Conversation={thread:{applicationId:app,jobId:'job',jobTitle:'Role',companyName:'Company',candidateName:'Candidate',status:'SUBMITTED',canSend:true,unreadCount:1,readThroughSequence:0,lastMessageAt:message.createdAt},messages:{content:[message],page:0,totalPages:1,totalElements:1}};
const inbox:MessageInbox={threads:{content:[conversation.thread],page:0,totalPages:1,totalElements:1},unreadCount:1};
describe('Application conversation workflow',()=>{
  const repo={inbox:vi.fn(),conversation:vi.fn(),send:vi.fn(),read:vi.fn()};
  const setup=()=>{TestBed.configureTestingModule({providers:[MessagesStore,{provide:MESSAGING_REPOSITORY,useValue:repo}]});TestBed.inject(LanguageService).current.set('EN');const store=TestBed.inject(MessagesStore);store.configure('user',false);return store;};
  beforeEach(()=>{sessionStorage.clear();vi.resetAllMocks();repo.inbox.mockReturnValue(of(inbox));repo.conversation.mockReturnValue(of(conversation));repo.send.mockReturnValue(of(message));repo.read.mockReturnValue(of({...conversation,thread:{...conversation.thread,unreadCount:0,readThroughSequence:3}}));});afterEach(()=>{vi.restoreAllMocks();sessionStorage.clear();});
  it('reports blocked persistence while retaining the same in-memory retry',async()=>{
    const store=setup();await store.open(app);vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('blocked');});repo.send.mockReturnValueOnce(throwError(()=>({status:503})));store.edit('Retry in this tab');await store.send();expect(store.pendingStored()).toBe(false);expect(store.pending()).not.toBeNull();const first=repo.send.mock.calls[0][2];await store.send();expect(repo.send.mock.calls[1][2]).toEqual(first);
  });
  it('keeps send retries byte-for-byte stable and restores the pending ID after reload',async()=>{
    let store=setup();await store.open(app);store.edit(' Hello ');repo.send.mockReturnValue(throwError(()=>({status:503})));await store.send();const first=repo.send.mock.calls[0][2];expect(first.body).toBe('Hello');expect(store.pending()).toEqual(first);expect(store.actionError()).toContain('unconfirmed');store.edit('Different');expect(store.draft()).toBe('Hello');
    TestBed.resetTestingModule();store=setup();await store.open(app);expect(store.pending()).toEqual(first);repo.send.mockReturnValue(of(message));await store.send();expect(repo.send.mock.calls[1][2]).toEqual(first);expect(store.pending()).toBeNull();expect(pendingMessage('user',app)).toBeNull();expect(store.draft()).toBe('');expect(store.notice()).toContain('sent');
  });
  it('prevents duplicate in-flight writes and requires explicit discard after a conflicting retry',async()=>{
    const store=setup();await store.open(app);store.edit('Hello');const request=new Subject<ApplicationMessage>();repo.send.mockReturnValue(request);const pending=store.send();await store.send();store.askDiscard();expect(store.discardConfirm()).toBe(false);expect(repo.send).toHaveBeenCalledTimes(1);
    request.error({status:409});await pending;expect(store.actionError()).toContain('conflicts');store.discard();expect(store.pending()).not.toBeNull();store.askDiscard();store.cancelDiscard();expect(store.pending()).not.toBeNull();store.askDiscard();store.discard();expect(store.pending()).toBeNull();expect(store.draft()).toBe('');expect(store.notice()).toContain('Delivered messages');
  });
  it('marks only the displayed sequence read and retains unread state on failure',async()=>{
    const store=setup();await store.open(app);repo.read.mockReturnValueOnce(throwError(()=>new Error()));await store.markDisplayedRead();expect(store.conversation()?.thread.unreadCount).toBe(1);expect(store.actionError()).toContain('Unable to mark');
    await store.markDisplayedRead();expect(repo.read).toHaveBeenLastCalledWith(false,app,3);expect(store.conversation()?.thread.readThroughSequence).toBe(3);expect(store.notice()).toContain('marked read');
  });
  it('releases the read busy state when refresh replaces an in-flight view',async()=>{
    const store=setup();await store.open(app);const response=new Subject<Conversation>();repo.read.mockReturnValue(response);const pending=store.markDisplayedRead();expect(store.reading()).toBe(true);await store.open(app);response.next({...conversation,thread:{...conversation.thread,unreadCount:0}});response.complete();await pending;expect(store.reading()).toBe(false);expect(store.conversation()?.thread.unreadCount).toBe(1);
  });
  it('does not send invalid or read-only new messages and reports missing threads truthfully',async()=>{
    const store=setup();await store.send();expect(repo.send).not.toHaveBeenCalled();await store.open(app);store.edit('a\u0000b');await store.send();expect(store.actionError()).toContain('unsupported');expect(repo.send).not.toHaveBeenCalled();
    repo.conversation.mockReturnValueOnce(of({...conversation,thread:{...conversation.thread,canSend:false}}));await store.open(app);store.edit('New');await store.send();expect(repo.send).not.toHaveBeenCalled();
    repo.conversation.mockReturnValueOnce(throwError(()=>({status:404})));await store.open(app);expect(store.conversation()).toBeNull();expect(store.conversationError()).toContain('unavailable');await store.open('bad');expect(store.conversationError()).toContain('Invalid application');
  });
  it('bounds stale results by session and conversation and recovers removed last pages',async()=>{
    const store=setup();const old=new Subject<Conversation>();repo.conversation.mockReturnValueOnce(old);const pending=store.open(app);store.configure('other',true);old.next(conversation);old.complete();await pending;expect(store.conversation()).toBeNull();expect(store.draft()).toBe('');
    repo.inbox.mockReturnValueOnce(of({...inbox,threads:{...inbox.threads,content:[],page:5,totalPages:2}})).mockReturnValueOnce(of({...inbox,threads:{...inbox.threads,page:1}}));await store.inbox(5);expect(repo.inbox).toHaveBeenLastCalledWith(true,1);
    repo.conversation.mockReturnValueOnce(of({...conversation,messages:{...conversation.messages,content:[],page:4,totalPages:2}})).mockReturnValueOnce(of({...conversation,messages:{...conversation.messages,page:1}}));await store.open(app,4);expect(repo.conversation).toHaveBeenLastCalledWith(true,app,1);
  });
  it('reports query errors and ignores pending results after close or disposal',async()=>{
    const store=setup();repo.inbox.mockReturnValueOnce(throwError(()=>new Error()));await store.inbox();expect(store.inboxError()).toContain('retry');repo.conversation.mockReturnValueOnce(throwError(()=>({status:503})));await store.open(app);expect(store.conversationError()).toContain('Unable to load');
    const old=new Subject<Conversation>();repo.conversation.mockReturnValueOnce(old);const pending=store.open(app);store.close();old.next(conversation);old.complete();await pending;expect(store.conversation()).toBeNull();
    const list=new Subject<MessageInbox>();repo.inbox.mockReturnValue(list);const loading=store.inbox();store.dispose();list.next(inbox);list.complete();await loading;expect(store.threads()).toHaveLength(0);
  });
});
