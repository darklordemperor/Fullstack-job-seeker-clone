import { PendingMessage } from '../../domain/messaging.model';

const prefix='jobsdb-pending-message:';
const key=(user:string,application:string)=>prefix+user+':'+application;
export function pendingMessage(user:string,application:string):PendingMessage|null {
  try{
    const raw=sessionStorage.getItem(key(user,application));if(!raw)return null;
    const value=JSON.parse(raw) as Partial<PendingMessage>;
    if(value&&typeof value.id==='string'&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value.id)&&typeof value.body==='string'&&value.body.trim().length>0&&value.body.length<=2000)return {id:value.id,body:value.body};
    removePendingMessage(user,application);return null;
  }catch{removePendingMessage(user,application);return null;}
}
export function savePendingMessage(user:string,application:string,message:PendingMessage):boolean {try{sessionStorage.setItem(key(user,application),JSON.stringify(message));return true;}catch{return false;}}
export function removePendingMessage(user:string,application:string):void {try{sessionStorage.removeItem(key(user,application));}catch{/* Storage may be unavailable. */}}
export function clearPendingMessages():void {try{for(let i=sessionStorage.length-1;i>=0;i--){const item=sessionStorage.key(i);if(item?.startsWith(prefix))sessionStorage.removeItem(item);}}catch{/* Signing out must still clear authentication when storage is blocked. */}}
