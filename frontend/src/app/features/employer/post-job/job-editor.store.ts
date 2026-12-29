import { inject } from '@angular/core';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { EMPLOYER_REPOSITORY } from '../../../core/di/repository.tokens';
import { Job } from '../../../domain/job.model';

export const JobEditorStore = signalStore(
  withState({ job: null as Job | null, loading: false, saving: false, error: '', actionError: '', notice: '' }),
  withMethods((store, repo = inject(EMPLOYER_REPOSITORY)) => {
    let destroyed = false;
    const message = (error: unknown) => {
      const value = error as { error?: { message?: string }; message?: string };
      return value?.error?.message ?? value?.message ?? 'Unable to save the job. Please retry.';
    };
    return {
      async load(id: string): Promise<Job | null> {
        patchState(store, { loading: true, error: '' });
        try {
          const job = await firstValueFrom(repo.job(id));
          if (destroyed) return null;
          patchState(store, { job }); return job;
        } catch (error) { if (!destroyed) patchState(store, { error: message(error) }); return null; }
        finally { if (!destroyed) patchState(store, { loading: false }); }
      },
      async save(payload: Partial<Job>, publish: boolean): Promise<boolean> {
        if (store.saving() || store.loading() || store.error()) return false;
        if (!payload.title?.trim() || !payload.description?.trim()) {
          patchState(store, { actionError: 'Job title and description are required.' }); return false;
        }
        patchState(store, { saving: true, actionError: '', notice: '' });
        try {
          const current = store.job();
          const job = await firstValueFrom(current ? repo.updateJob(current.id, payload) : repo.createJob(payload));
          if (destroyed) return false;
          // Keep the committed ID before publication so retries update the same draft.
          patchState(store, { job });
          if (publish && job.status !== 'ACTIVE') {
            const active = await firstValueFrom(repo.updateJobStatus(job.id, 'ACTIVE'));
            if (destroyed) return false;
            patchState(store, { job: active });
          }
          patchState(store, { notice: publish ? 'Job published for job seekers' : 'Job saved' });
          return true;
        } catch (error) {
          if (!destroyed) patchState(store, { actionError: message(error) + (store.job() ? ' Your job is saved. Retry to update or publish the same job.' : '') });
          return false;
        } finally { if (!destroyed) patchState(store, { saving: false }); }
      },
      dispose(): void { destroyed = true; },
    };
  }),
  withHooks({ onDestroy(store) { store.dispose(); } }),
);
