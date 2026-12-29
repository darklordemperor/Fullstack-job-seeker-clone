import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { EmployerRepository } from './employer.repository';

describe('EmployerRepository bulk actions and CSV export', () => {
  let repo: EmployerRepository;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    repo = TestBed.inject(EmployerRepository);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('posts bulk transitions and requests CSV blob export', async () => {
    const bulkPromise = firstValueFrom(repo.bulkMoveApplicants(
      'job-1',
      [{ applicationId: 'app-1', expectedStatus: 'SUBMITTED' }],
      'REVIEWING',
      'Shortlisted'
    ));
    const bulkReq = http.expectOne('/api/employer/jobs/job-1/applicants/bulk-status');
    expect(bulkReq.request.method).toBe('POST');
    bulkReq.flush({ data: { updated: [{ id: 'app-1', status: 'REVIEWING' }], failed: [] } });
    expect((await bulkPromise).updated).toHaveLength(1);

    const csvPromise = firstValueFrom(repo.exportApplicantsCsv('job-1', 'REVIEWING'));
    const csvReq = http.expectOne('/api/employer/jobs/job-1/applicants/export.csv?status=REVIEWING');
    expect(csvReq.request.responseType).toBe('blob');
    csvReq.flush(new Blob(['applicationId\napp-1'], { type: 'text/csv' }));
    expect((await csvPromise).size).toBeGreaterThan(0);
  });
});
