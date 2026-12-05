import { NextRequest } from 'next/server';
import { extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { getCurrentUser } from '@/lib/auth';
import { generateId, generateOrderCode } from '@/lib/crypto';
import { appendLog, getStoreState, mutateStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return jsonNoStore({ deposits: [] });
  }
  const state = await getStoreState();
  const deposits = state.deposits
    .filter((d) => d.userId === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return jsonNoStore({ deposits });
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return jsonError('Vui lòng đăng nhập để nạp tiền vào ví.', 401);
    }

    const body = (await request.json()) as { amount?: number };
    const amount = Math.round(Number(body.amount || 0));
    if (!Number.isFinite(amount) || amount < 10000 || amount > 50000000) {
      return jsonError('Số tiền nạp phải từ 10.000₫ đến 50.000.000₫.', 400);
    }

    const { result: deposit, state } = await mutateStore('create_deposit', (draft) => {
      const reqItem = {
        id: generateId('dep'),
        code: generateOrderCode('NAP'),
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        amount,
        status: 'pending' as const,
        createdAt: new Date().toISOString(),
      };
      draft.deposits.unshift(reqItem);
      appendLog(
        draft,
        user.name,
        'DEPOSIT_REQUEST',
        reqItem.code,
        `Tạo yêu cầu nạp ví ${amount.toLocaleString('vi-VN')}₫ (${reqItem.code}).`
      );
      return reqItem;
    });

    return jsonNoStore({ deposit, version: state.version }, 201);
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể tạo yêu cầu nạp tiền.'), 400);
  }
}
