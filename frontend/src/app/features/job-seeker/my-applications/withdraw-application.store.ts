import { inject } from '@angular/core';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { JOB_SEEKER_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { JobApplication } from '../../../domain/application.model';
import { canWithdrawApplication } from '../../../domain/application-transitions';

export const WithdrawApplicationStore = signalStore(
  withState({ selected: null as JobApplication | null, busy: false, error: '', notice: '' }),
  withMethods((store, repo = inject(JOB_SEEKER_REPOSITORY), language = inject(LanguageService)) => {
    let disposed = false;
    return {
      select(application: JobApplication): void {
        if (!store.busy() && canWithdrawApplication(application.status)) patchState(store, { selected: application, error: '', notice: '' });
      },
      cancel(): void { if (!store.busy()) patchState(store, { selected: null, error: '' }); },
      async confirm(): Promise<JobApplication | null> {
        const selected = store.selected();
        if (store.busy() || !selected) return null;
        patchState(store, { busy: true, error: '' });
        try {
          const result = await firstValueFrom(repo.withdraw(selected.id, selected.status));
          if (disposed) return null;
          patchState(store, { selected: null, notice: language.text('Application withdrawn. Your history is retained.', 'ถอนใบสมัครแล้ว ระบบยังเก็บประวัติการสมัครไว้') });
          return result;
        } catch {
          if (!disposed) patchState(store, { error: language.text('Unable to withdraw. Reload the application to check its latest status, then retry.', 'ถอนใบสมัครไม่สำเร็จ กรุณาโหลดสถานะล่าสุดแล้วลองใหม่') });
          return null;
        } finally { if (!disposed) patchState(store, { busy: false }); }
      },
      dispose(): void { disposed = true; },
    };
  }),
  withHooks({ onDestroy(store) { store.dispose(); } }),
);
