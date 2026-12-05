import { NextRequest } from 'next/server';
import { extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { getCurrentUser } from '@/lib/auth';
import { getStoreState, mutateStore, placeOrderInState, type PlaceOrderInput } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  const state = await getStoreState();
  const code = (request.nextUrl.searchParams.get('code') || '').trim().toUpperCase();
  const contact = (request.nextUrl.searchParams.get('contact') || '').trim().toLowerCase();

  if (code) {
    const matched = state.orders.filter((o) => {
      if (o.orderCode.toUpperCase() !== code) return false;
      if (user?.role === 'admin') return true;
      if (user && o.userId === user.id) return true;
      if (
        contact &&
        (o.customerEmail.toLowerCase() === contact || o.customerPhone.toLowerCase() === contact)
      ) {
        return true;
      }
      return false;
    });
    return jsonNoStore({ orders: matched });
  }

  if (!user) {
    return jsonNoStore({ orders: [] });
  }

  const orders = state.orders
    .filter(
      (o) =>
        o.userId === user.id || o.customerEmail.toLowerCase() === user.email.toLowerCase()
    )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return jsonNoStore({ orders });
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    const body = (await request.json()) as Partial<PlaceOrderInput>;

    const input: PlaceOrderInput = {
      userId: user?.id,
      customerName: body.customerName || user?.name || '',
      customerEmail: body.customerEmail || user?.email || '',
      customerPhone: body.customerPhone || user?.phone || '',
      customerNote: body.customerNote,
      paymentMethod: body.paymentMethod === 'wallet' ? 'wallet' : 'vietqr',
      couponCode: body.couponCode,
      instantConfirmPayment: Boolean(body.instantConfirmPayment),
      items: Array.isArray(body.items) ? body.items : [],
    };

    const { result: order, state } = await mutateStore('place_order', (draft) =>
      placeOrderInState(draft, input)
    );

    const updatedUser = user
      ? state.users.find((u) => u.id === user.id)
      : undefined;

    return jsonNoStore(
      {
        order,
        balance: updatedUser?.balance,
        version: state.version,
      },
      201
    );
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể tạo đơn hàng.'), 400);
  }
}
