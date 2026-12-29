import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface RealtimeEvent {
  type: 'notification' | 'message';
  kind?: string;
  href?: string;
  applicationId?: string;
  sequence?: number;
}

@Injectable({ providedIn: 'root' })
export class RealtimeEventsService {
  private readonly eventsSubject = new Subject<RealtimeEvent>();
  readonly events$ = this.eventsSubject.asObservable();
  private abortController?: AbortController;

  connect(accessToken: string): void {
    this.disconnect();
    if (!accessToken || typeof fetch !== 'function' || typeof ReadableStream === 'undefined') {
      return;
    }
    const controller = new AbortController();
    this.abortController = controller;
    void this.consume(accessToken, controller.signal);
  }

  disconnect(): void {
    this.abortController?.abort();
    this.abortController = undefined;
  }

  parseChunk(raw: string): RealtimeEvent[] {
    const parsed: RealtimeEvent[] = [];
    for (const block of raw.split(/\r?\n\r?\n/)) {
      let eventType = '';
      let dataLine = '';
      for (const line of block.split(/\r?\n/)) {
        if (line.startsWith('event:')) eventType = line.slice(6).trim();
        else if (line.startsWith('data:')) dataLine += line.slice(5).trim();
      }
      if ((eventType === 'notification' || eventType === 'message') && dataLine) {
        try {
          const payload = JSON.parse(dataLine) as Partial<RealtimeEvent>;
          parsed.push({ ...payload, type: eventType });
        } catch {
          // Ignore malformed SSE payload frames.
        }
      }
    }
    return parsed;
  }

  private async consume(accessToken: string, signal: AbortSignal): Promise<void> {
    try {
      const response = await fetch(`${environment.apiUrl}/notifications/stream`, {
        headers: { Authorization: `Bearer ${accessToken}`, Accept: 'text/event-stream' },
        credentials: 'include',
        signal,
      });
      if (!response.ok || !response.body) return;
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      while (!signal.aborted) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const boundary = buffer.lastIndexOf('\n\n');
        if (boundary !== -1) {
          const complete = buffer.slice(0, boundary + 2);
          buffer = buffer.slice(boundary + 2);
          for (const evt of this.parseChunk(complete)) {
            this.eventsSubject.next(evt);
          }
        }
      }
    } catch {
      // Fallback polling in NotificationsStore remains active when SSE disconnects.
    }
  }
}
