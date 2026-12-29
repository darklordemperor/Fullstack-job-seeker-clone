import { inject } from '@angular/core';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { COMPANY_REPOSITORY } from '../../core/di/repository.tokens';
import { LanguageService } from '../../core/i18n/language.service';
import { FollowedCompany } from '../../domain/company.model';

export const FollowingStore = signalStore(
  withState({ companies: [] as FollowedCompany[], page: 0, totalPages: 1, loading: false, pending: '', error: '', notice: '' }),
  withMethods((store, repo = inject(COMPANY_REPOSITORY), language = inject(LanguageService)) => {
    let version = 0, disposed = false;
    const load = async (page = 0): Promise<void> => {
      const current = ++version; patchState(store, { companies: [], page, loading: true, pending: '', error: '', notice: '' });
      try {
        let result = await firstValueFrom(repo.following(page));
        if (disposed || current !== version) return;
        if (page > 0 && !result.content.length) result = await firstValueFrom(repo.following(Math.max(0, result.totalPages - 1)));
        if (!disposed && current === version) patchState(store, { companies: result.content, page: result.page, totalPages: result.totalPages });
      } catch { if (!disposed && current === version) patchState(store, { error: language.text('Unable to load followed companies. Please retry.', 'โหลดบริษัทที่ติดตามไม่สำเร็จ กรุณาลองใหม่') }); }
      finally { if (!disposed && current === version) patchState(store, { loading: false }); }
    };
    return {
      load,
      async update(id: string, alerts: boolean): Promise<void> {
        if (store.loading() || store.pending()) return;
        const current = version; patchState(store, { pending: id, error: '', notice: '' });
        try { const state = await firstValueFrom(repo.follow(id, alerts)); if (!disposed && current === version) patchState(store, { companies: store.companies().map(c => c.id === id ? { ...c, alertsEnabled: state.alertsEnabled } : c), notice: language.text('Alert preference saved.', 'บันทึกการแจ้งเตือนแล้ว') }); }
        catch { if (!disposed && current === version) patchState(store, { error: language.text('Unable to save alerts. Please retry.', 'บันทึกการแจ้งเตือนไม่สำเร็จ กรุณาลองใหม่') }); }
        finally { if (!disposed && current === version) patchState(store, { pending: '' }); }
      },
      async unfollow(id: string): Promise<void> {
        if (store.loading() || store.pending()) return;
        const current = version; patchState(store, { pending: id, error: '', notice: '' });
        try { await firstValueFrom(repo.unfollow(id)); if (!disposed && current === version) await load(store.page()); }
        catch { if (!disposed && current === version) patchState(store, { error: language.text('Unable to unfollow. Please retry.', 'เลิกติดตามไม่สำเร็จ กรุณาลองใหม่') }); }
        finally { if (!disposed && current === version) patchState(store, { pending: '' }); }
      },
      dispose() { disposed = true; ++version; },
    };
  }), withHooks({ onDestroy(store) { store.dispose(); } }),
);
