import { clearPendingMessages, pendingMessage, removePendingMessage, savePendingMessage } from './pending-message.storage';
const id='11111111-1111-4111-8111-111111111111';
describe('Session-scoped pending message storage',()=>{
  beforeEach(()=>sessionStorage.clear());afterEach(()=>{vi.restoreAllMocks();sessionStorage.clear();});
  it('isolates users and applications and clears only message retry drafts',()=>{
    const message={id,body:'Private draft'};savePendingMessage('a','one',message);savePendingMessage('b','two',message);sessionStorage.setItem('unrelated','keep');
    expect(pendingMessage('a','one')).toEqual(message);expect(pendingMessage('b','one')).toBeNull();removePendingMessage('a','one');expect(pendingMessage('a','one')).toBeNull();expect(pendingMessage('b','two')).toEqual(message);
    clearPendingMessages();expect(pendingMessage('b','two')).toBeNull();expect(sessionStorage.getItem('unrelated')).toBe('keep');
  });
  it.each(['invalid json','null',JSON.stringify({id:'invalid',body:'Text'}),JSON.stringify({id,body:''}),JSON.stringify({id,body:'x'.repeat(2001)})])('drops corrupt or invalid cached drafts',value=>{
    sessionStorage.setItem('jobsdb-pending-message:a:one',value);expect(pendingMessage('a','one')).toBeNull();expect(sessionStorage.getItem('jobsdb-pending-message:a:one')).toBeNull();
  });
  it('keeps blocked browser storage from breaking retry state or sign-out cleanup',()=>{
    vi.spyOn(Storage.prototype,'getItem').mockImplementation(()=>{throw new Error('blocked');});vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('blocked');});vi.spyOn(Storage.prototype,'removeItem').mockImplementation(()=>{throw new Error('blocked');});vi.spyOn(Storage.prototype,'key').mockImplementation(()=>{throw new Error('blocked');});
    expect(pendingMessage('a','one')).toBeNull();expect(savePendingMessage('a','one',{id,body:'Draft'})).toBe(false);expect(()=>removePendingMessage('a','one')).not.toThrow();expect(()=>clearPendingMessages()).not.toThrow();
  });
});
