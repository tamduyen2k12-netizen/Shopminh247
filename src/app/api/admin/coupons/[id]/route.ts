import { NextRequest } from 'next/server';
import { ensureAdmin, extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { appendLog, mutateStore } from '@/lib/store';
import type { Coupon } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await request.json()) as Partial<Coupon>;
    const { result: coupon, state } = await mutateStore('admin_update_coupon', (draft) => {
      const target = draft.coupons.find((c) => c.id === id);
      if (!target) throw new Error('Không tìm thấy mã giảm giá.');
      if (typeof body.code === 'string' && body.code.trim()) target.code = body.code.trim().toUpperCase();
      if (body.type === 'fixed' || body.type === 'percent') target.type = body.type;
      if (body.value !== undefined) target.value = Math.max(1, Math.round(Number(body.value)));
      if (body.minOrder !== undefined) target.minOrder = Math.max(0, Math.round(Number(body.minOrder)));
      if (body.maxUses !== undefined) target.maxUses = Math.max(0, Math.floor(Number(body.maxUses)));
      if (typeof body.active === 'boolean') target.active = body.active;
      if (body.expiresAt !== undefined) target.expiresAt = body.expiresAt || undefined;
      if (typeof body.description === 'string') target.description = body.description.trim();
      appendLog(draft, auth.admin.name, 'UPDATE_COUPON', target.code, `Cập nhật mã ${target.code}.`);
      return target;
    });
    return jsonNoStore({ coupon, version: state.version });
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể cập nhật mã giảm giá.'), 400);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const { state } = await mutateStore('admin_delete_coupon', (draft) => {
      const idx = draft.coupons.findIndex((c) => c.id === id);
      if (idx === -1) throw new Error('Không tìm thấy mã giảm giá.');
      const [removed] = draft.coupons.splice(idx, 1);
      appendLog(draft, auth.admin.name, 'DELETE_COUPON', removed.code, `Xóa mã ${removed.code}.`);
    });
    return jsonNoStore({ ok: true, version: state.version });
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể xóa mã giảm giá.'), 400);
  }
}
