import { RealtimeEventsService } from './realtime-events.service';

describe('RealtimeEventsService', () => {
  it('parses notification and message SSE frames and ignores malformed or connected blocks', () => {
    const service = new RealtimeEventsService();
    const events = service.parseChunk(
      'event: connected\ndata: {"status":"ok"}\n\n' +
      'event: notification\ndata: {"type":"notification","kind":"NEW_APPLICATION","href":"/employer/applicants/1"}\n\n' +
      'event: message\ndata: {"type":"message","applicationId":"app-1","sequence":3}\n\n' +
      'event: notification\ndata: not-json\n\n'
    );
    expect(events).toHaveLength(2);
    expect(events[0]).toEqual({ type: 'notification', kind: 'NEW_APPLICATION', href: '/employer/applicants/1' });
    expect(events[1]).toEqual({ type: 'message', applicationId: 'app-1', sequence: 3 });
  });
});
