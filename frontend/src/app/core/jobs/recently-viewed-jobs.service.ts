import { Injectable, signal } from '@angular/core';

export interface RecentJobEntry {
  id: string;
  title: string;
  companyName: string;
  location: string;
}

const STORAGE_KEY = 'jobsdb.recent-jobs.v1';
const MAX_ITEMS = 8;

@Injectable({ providedIn: 'root' })
export class RecentlyViewedJobsService {
  readonly items = signal<RecentJobEntry[]>(this.read());

  record(entry: RecentJobEntry): void {
    if (!entry.id || !entry.title) return;
    const next = [entry, ...this.items().filter(i => i.id !== entry.id)].slice(0, MAX_ITEMS);
    this.items.set(next);
    this.write(next);
  }

  clear(): void {
    this.items.set([]);
    try {
      globalThis.localStorage?.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }

  private read(): RecentJobEntry[] {
    try {
      const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, MAX_ITEMS) : [];
    } catch {
      return [];
    }
  }

  private write(list: RecentJobEntry[]): void {
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore storage errors
    }
  }
}
