import { NextRequest } from 'next/server';
import { ensureAdmin, extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { createInitialStoreState } from '@/lib/seed';
import { appendLog, mutateStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as { action?: 'reset_demo' };
    if (body.action !== 'reset_demo') {
      return jsonError('Hành động không được hỗ trợ.', 400);
    }

    const { state } = await mutateStore('admin_reset_demo', (draft) => {
      const fresh = createInitialStoreState();
      draft.settings = fresh.settings;
      draft.categories = fresh.categories;
      draft.products = fresh.products;
      draft.inventory = fresh.inventory;
      draft.vpsPlans = fresh.vpsPlans;
      draft.coupons = fresh.coupons;
      draft.banners = fresh.banners;
      draft.orders = fresh.orders;
      draft.deposits = fresh.deposits;
      appendLog(
        draft,
        auth.admin.name,
        'RESET_DEMO',
        'Shopminh247',
        'Khôi phục toàn bộ dữ liệu mẫu Shopminh247 về trạng thái ban đầu.'
      );
    });

    return jsonNoStore({ ok: true, version: state.version });
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể khôi phục dữ liệu.'), 400);
  }
}
