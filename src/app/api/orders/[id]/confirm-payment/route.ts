import { NextRequest } from 'next/server';
import { extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { getCurrentUser } from '@/lib/auth';
import { confirmCustomerPaymentInState, mutateStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

const CUSTOMER_CONFIRM_MESSAGE =
  'Đơn hàng của bạn sẽ gửi cho bạn ngay khi tiền vào';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    const body = (await request.json().catch(() => ({}))) as { orderCode?: string };

    const { result: order, state } = await mutateStore('customer_confirm_payment', (draft) => {
      const existing = draft.orders.find((o) => o.id === id);
      if (!existing) {
        throw new Error('Không tìm thấy đơn hàng.');
      }
      const isOwner =
        (user && (user.role === 'admin' || existing.userId === user.id)) ||
        (body.orderCode && body.orderCode.toUpperCase() === existing.orderCode.toUpperCase());
      if (!isOwner) {
        throw new Error('Bạn không có quyền xác nhận đơn hàng này.');
      }

      // Never auto-deliver or auto-complete; only notify Admin to verify incoming funds
      return confirmCustomerPaymentInState(
        draft,
        existing.id,
        user?.name || existing.customerName
      );
    });

    return jsonNoStore({
      order,
      message: CUSTOMER_CONFIRM_MESSAGE,
      version: state.version,
    });
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể xác nhận thanh toán.'), 400);
  }
}
