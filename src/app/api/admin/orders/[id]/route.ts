import { NextRequest } from 'next/server';
import { ensureAdmin, extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { mutateStore, updateOrderStatusInState } from '@/lib/store';
import type { OrderStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      status?: OrderStatus;
      adminNote?: string;
      deliveredByItemIndex?: Record<number, string[]>;
    };

    const { result: order, state } = await mutateStore('admin_update_order', (draft) =>
      updateOrderStatusInState(draft, id, body, auth.admin.name)
    );
    return jsonNoStore({ order, version: state.version });
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể cập nhật đơn hàng.'), 400);
  }
}
