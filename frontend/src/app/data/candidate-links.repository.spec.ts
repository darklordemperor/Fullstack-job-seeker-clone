import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { CandidateLinksRepository } from './candidate-links.repository';

describe('CandidateLinksRepository', () => {
  it('loads and saves candidate portfolio links', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const repo = TestBed.inject(CandidateLinksRepository);
    const http = TestBed.inject(HttpTestingController);

    const getP = firstValueFrom(repo.getLinks());
    http.expectOne('/api/job-seeker/links').flush({ success: true, data: { portfolioUrl: 'https://me.dev', githubUrl: null, linkedinUrl: null, updatedAt: null }, message: 'ok' });
    expect((await getP).portfolioUrl).toBe('https://me.dev');

    const saveP = firstValueFrom(repo.saveLinks({ portfolioUrl: 'https://me.dev', githubUrl: 'https://github.com/me', linkedinUrl: null }));
    const req = http.expectOne('/api/job-seeker/links');
    expect(req.request.method).toBe('PUT');
    req.flush({ success: true, data: { portfolioUrl: 'https://me.dev', githubUrl: 'https://github.com/me', linkedinUrl: null, updatedAt: '2026-12-29T00:00:00Z' }, message: 'ok' });
    expect((await saveP).githubUrl).toBe('https://github.com/me');
    http.verify();
  });
});
