import { APIRequestContext,expect } from '@playwright/test';

export async function capturedMail(request:APIRequestContext,email:string,subject:string):Promise<string>{
  let id='';
  await expect.poll(async()=>{
    const response=await request.get('http://127.0.0.1:8125/api/v1/search',{params:{query:`to:${email}`}});
    expect(response.ok()).toBe(true);
    const messages=(await response.json()).messages as {ID:string;Subject:string}[];
    id=messages.find(message=>message.Subject===subject)?.ID??'';return !!id;
  },{timeout:30_000,message:'Expected email in the isolated local SMTP sink'}).toBe(true);
  const response=await request.get(`http://127.0.0.1:8125/api/v1/message/${id}`);
  return (await response.json()).Text as string;
}
