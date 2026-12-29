import { prepareMessage } from './message.rules';
describe('Plain application messages',()=>{
  it('normalizes multiline Thai text and retains literal markup',()=>{
    expect(prepareMessage('  สวัสดี\r\nHello\t<script>text</script>  ')).toBe('สวัสดี\nHello\t<script>text</script>');expect(prepareMessage('x'.repeat(2000))).toHaveLength(2000);
  });
  it.each(['',' \n ','x'.repeat(2001),'a\u0000b','a\rb','a\u007fb'])('rejects invalid plain text',value=>{expect(()=>prepareMessage(value)).toThrow('1 to 2000');});
});
