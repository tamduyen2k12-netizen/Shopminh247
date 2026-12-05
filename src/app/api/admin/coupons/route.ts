import { NextRequest } from 'next/server';
import { ensureAdmin, extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { generateId } from '@/lib/crypto';
import { appendLog, mutateStore } from '@/lib/store';
import type { Coupon } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as Partial<Coupon>;
    const code = (body.code || '').trim().toUpperCase();
    if (!code) return jsonError('Vui lòng nhập mã giảm giá.', 400);

    const { result: coupon, state } = await mutateStore('admin_create_coupon', (draft) => {
      if (draft.coupons.some((c) => c.code.toUpperCase() === code)) {
        throw new Error('Mã giảm giá này đã tồn tại.');
      }
      const created: Coupon = {
        id: generateId('cpn'),
        code,
        type: body.type === 'fixed' ? 'fixed' : 'percent',
        value: Math.max(1, Math.round(Number(body.value || 10))),
        minOrder: Math.max(0, Math.round(Number(body.minOrder || 0))),
        maxUses: Math.max(0, Math.floor(Number(body.maxUses || 100))),
        usedCount: 0,
        active: body.active !== false,
        expiresAt: body.expiresAt || undefined,
        description: (body.description || '').trim() || `Ưu đãi mã ${code}`,
      };
      draft.coupons.unshift(created);
      appendLog(draft, auth.admin.name, 'CREATE_COUPON', created.code, `Tạo mã giảm giá ${created.code}.`);
      return created;
    });

    return jsonNoStore({ coupon, version: state.version }, 201);
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể tạo mã giảm giá.'), 400);
  }
}
