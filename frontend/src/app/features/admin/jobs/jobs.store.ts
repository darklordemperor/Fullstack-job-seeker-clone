import { inject } from '@angular/core';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { ADMIN_REPOSITORY } from '../../../core/di/repository.tokens';
import { AdminJob } from '../../../domain/admin.model';

export const AdminJobsStore = signalStore(
  withState({ items: [] as AdminJob[], selected: null as AdminJob | null, page: 0, totalPages: 1, loading: false, saving: false, error: '', actionError: '', notice: '' }),
  withMethods((store, repo = inject(ADMIN_REPOSITORY)) => {
    let version = 0, destroyed = false;
    async function load(page = store.page()): Promise<void> {
      const current = ++version;
      patchState(store, { loading: true, error: '', items: [] });
      try {
        let result = await firstValueFrom(repo.jobsPage(page));
        if (result.page > 0 && !result.content.length) result = await firstValueFrom(repo.jobsPage(Math.max(0, result.totalPages - 1)));
        if (!destroyed && current === version) patchState(store, { items: result.content, page: result.page, totalPages: result.totalPages });
      } catch { if (!destroyed && current === version) patchState(store, { error: 'Unable to load jobs. Please retry.' }); }
      finally { if (!destroyed && current === version) patchState(store, { loading: false }); }
    }
    return {
      load,
      select(job: AdminJob | null): void { if (!store.saving()) patchState(store, { selected: job, actionError: '' }); },
      async close(): Promise<void> {
        const job = store.selected(); if (!job || job.status === 'CLOSED' || store.saving()) return;
        patchState(store, { saving: true, actionError: '', notice: '' });
        try {
          await firstValueFrom(repo.closeJob(job.id));
          if (destroyed) return;
          patchState(store, { selected: null, notice: 'Job closed. It is no longer available for new applications.' });
          await load();
        } catch { if (!destroyed) patchState(store, { actionError: 'Unable to close this job. Please retry.' }); }
        finally { if (!destroyed) patchState(store, { saving: false }); }
      },
      dispose(): void { destroyed = true; ++version; },
    };
  }), withHooks({ onDestroy(store) { store.dispose(); } }),
);
