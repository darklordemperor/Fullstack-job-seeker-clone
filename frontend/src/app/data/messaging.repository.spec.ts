import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { MessagingRepository } from './messaging.repository';
describe('Participant messaging HTTP contract',()=>{
  let repo:MessagingRepository,http:HttpTestingController;
  beforeEach(()=>{TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting()]});repo=TestBed.inject(MessagingRepository);http=TestBed.inject(HttpTestingController);});afterEach(()=>http.verify());
  it.each([false,true])('uses role-owned endpoints and explicit send/read fields for employer=%s',async(employer)=>{
    const prefix='/api/'+(employer?'employer':'job-seeker'),path=prefix+'/applications/a%2Fb/messages';
    const inbox=firstValueFrom(repo.inbox(employer,2));http.expectOne(prefix+'/messages?page=2&size=8').flush({data:{threads:{content:[]},unreadCount:0}});expect((await inbox).unreadCount).toBe(0);
    const conversation=firstValueFrom(repo.conversation(employer,'a/b',3));http.expectOne(path+'?page=3&size=20').flush({data:{messages:{content:[]}}});expect((await conversation).messages.content).toEqual([]);
    const send=firstValueFrom(repo.send(employer,'a/b',{id:'key',body:'Text',...{senderId:'never-send'}}));const write=http.expectOne(path);expect(write.request.method).toBe('POST');expect(write.request.body).toEqual({clientMessageId:'key',body:'Text'});write.flush({data:{id:'message'}});expect((await send).id).toBe('message');
    const read=firstValueFrom(repo.read(employer,'a/b',5));const update=http.expectOne(path+'/read');expect(update.request.method).toBe('PUT');expect(update.request.body).toEqual({throughSequence:5});update.flush({data:{messages:{content:[]}}});await read;
  });
  it('propagates missing and failed conversations instead of inventing a thread',async()=>{
    const pending=firstValueFrom(repo.conversation(false,'missing',0));const failure=expect(pending).rejects.toMatchObject({status:404});http.expectOne('/api/job-seeker/applications/missing/messages?page=0&size=20').flush({}, {status:404,statusText:'Not found'});await failure;
  });
});
