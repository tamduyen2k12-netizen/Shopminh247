import { NextRequest } from 'next/server';
import { ensureAdmin, extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { appendLog, mutateStore } from '@/lib/store';
import type { SiteSettings } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function PUT(request: NextRequest) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as Partial<SiteSettings>;
    const { result: settings, state } = await mutateStore('admin_update_settings', (draft) => {
      draft.settings = {
        ...draft.settings,
        brandName: (body.brandName ?? draft.settings.brandName).trim() || 'Shopminh247',
        tagline: (body.tagline ?? draft.settings.tagline).trim(),
        heroBadge: (body.heroBadge ?? draft.settings.heroBadge).trim(),
        heroTitle: (body.heroTitle ?? draft.settings.heroTitle).trim(),
        heroSubtitle: (body.heroSubtitle ?? draft.settings.heroSubtitle).trim(),
        announcementText: (body.announcementText ?? draft.settings.announcementText).trim(),
        announcementActive:
          typeof body.announcementActive === 'boolean'
            ? body.announcementActive
            : draft.settings.announcementActive,
        maintenanceMode:
          typeof body.maintenanceMode === 'boolean'
            ? body.maintenanceMode
            : draft.settings.maintenanceMode,
        zaloUrl: (body.zaloUrl ?? draft.settings.zaloUrl).trim(),
        telegramUrl: (body.telegramUrl ?? draft.settings.telegramUrl).trim(),
        facebookUrl: (body.facebookUrl ?? draft.settings.facebookUrl).trim(),
        supportEmail: (body.supportEmail ?? draft.settings.supportEmail).trim(),
        workingHours: (body.workingHours ?? draft.settings.workingHours).trim(),
        bankBin: (body.bankBin ?? draft.settings.bankBin).trim(),
        bankName: (body.bankName ?? draft.settings.bankName).trim(),
        bankAccountNo: (body.bankAccountNo ?? draft.settings.bankAccountNo).trim(),
        bankAccountName: (body.bankAccountName ?? draft.settings.bankAccountName).trim(),
      };
      appendLog(
        draft,
        auth.admin.name,
        'UPDATE_SETTINGS',
        draft.settings.brandName,
        'Cập nhật cài đặt cửa hàng, thông tin thanh toán VietQR & giao diện.'
      );
      return draft.settings;
    });

    return jsonNoStore({ settings, version: state.version });
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể lưu cài đặt.'), 400);
  }
}
