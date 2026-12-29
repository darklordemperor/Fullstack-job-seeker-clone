import { TestBed } from '@angular/core/testing';
import { RecentlyViewedJobsService } from './recently-viewed-jobs.service';

describe('RecentlyViewedJobsService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('records unique jobs up to 8 items and clears history', () => {
    const svc = TestBed.inject(RecentlyViewedJobsService);
    svc.clear();
    for (let i = 1; i <= 10; i++) {
      svc.record({ id: `j-${i}`, title: `Role ${i}`, companyName: 'Acme', location: 'Bangkok' });
    }
    expect(svc.items().length).toBe(8);
    expect(svc.items()[0].id).toBe('j-10');

    svc.record({ id: 'j-5', title: 'Role 5', companyName: 'Acme', location: 'Bangkok' });
    expect(svc.items()[0].id).toBe('j-5');
    expect(svc.items().length).toBe(8);

    svc.clear();
    expect(svc.items()).toEqual([]);
  });
});
