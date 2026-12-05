import { NextRequest } from 'next/server';
import { jsonError, jsonNoStore } from '@/lib/api-helpers';
import { calculateCouponDiscount, getStoreState } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { code?: string; subtotal?: number };
    const code = (body.code || '').trim().toUpperCase();
    const subtotal = Number(body.subtotal || 0);
    if (!code) {
      return jsonError('Vui lòng nhập mã giảm giá.', 400);
    }
    const state = await getStoreState();
    const coupon = state.coupons.find((c) => c.code.toUpperCase() === code);
    const result = calculateCouponDiscount(coupon, subtotal);
    if (!result.valid || !coupon) {
      return jsonError(result.error || 'Mã giảm giá không hợp lệ.', 400);
    }
    return jsonNoStore({
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      discount: result.discount,
      description: coupon.description,
    });
  } catch {
    return jsonError('Không thể kiểm tra mã giảm giá.', 400);
  }
}
