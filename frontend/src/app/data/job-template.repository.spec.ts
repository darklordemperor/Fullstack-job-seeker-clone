import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { JobTemplateRepository } from './job-template.repository';

describe('JobTemplateRepository', () => {
  it('lists, creates, and deletes employer job templates', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const repo = TestBed.inject(JobTemplateRepository);
    const http = TestBed.inject(HttpTestingController);

    const listP = firstValueFrom(repo.listTemplates());
    http.expectOne('/api/employer/job-templates').flush({ success: true, data: [], message: 'ok' });
    expect(await listP).toEqual([]);

    const createP = firstValueFrom(repo.createTemplate({ name: 'Backend', title: 'Java Dev', description: 'Build APIs' }));
    const createReq = http.expectOne('/api/employer/job-templates');
    expect(createReq.request.method).toBe('POST');
    createReq.flush({ success: true, data: { id: 't-1', employerId: 'e-1', name: 'Backend', title: 'Java Dev', description: 'Build APIs', location: null, salaryMin: null, salaryMax: null, salaryCurrency: 'THB', employmentType: null, workMode: null, createdAt: '2026-12-29T00:00:00Z' }, message: 'ok' });
    expect((await createP).id).toBe('t-1');

    const delP = firstValueFrom(repo.deleteTemplate('t-1'));
    const delReq = http.expectOne('/api/employer/job-templates/t-1');
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush({ success: true, data: null, message: 'ok' });
    await delP;
    http.verify();
  });
});
