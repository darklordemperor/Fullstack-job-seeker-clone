export function prepareMessage(value: string): string {
  const body=value.replace(/\r\n/g,'\n').trim();
  if(!body||body.length>2000||/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/.test(body))throw new Error('Enter 1 to 2000 characters without unsupported controls');
  return body;
}
