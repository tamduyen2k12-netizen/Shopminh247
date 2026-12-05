import { NextRequest } from 'next/server';
import { ensureAdmin, extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { appendLog, mutateStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await request.json()) as { status?: 'approved' | 'rejected' };
    if (body.status !== 'approved' && body.status !== 'rejected') {
      return jsonError('Trạng thái không hợp lệ.', 400);
    }

    const { result: deposit, state } = await mutateStore('admin_process_deposit', (draft) => {
      const target = draft.deposits.find((d) => d.id === id);
      if (!target) throw new Error('Không tìm thấy yêu cầu nạp tiền.');
      if (target.status !== 'pending') {
        throw new Error('Yêu cầu nạp tiền này đã được xử lý trước đó.');
      }
      target.status = body.status!;
      target.processedAt = new Date().toISOString();

      if (body.status === 'approved') {
        const user = draft.users.find((u) => u.id === target.userId);
        if (user) {
          user.balance += target.amount;
        }
        appendLog(
          draft,
          auth.admin.name,
          'APPROVE_DEPOSIT',
          target.code,
          `Duyệt nạp ${target.amount.toLocaleString('vi-VN')}₫ cho ${target.userEmail}.`
        );
      } else {
        appendLog(
          draft,
          auth.admin.name,
          'REJECT_DEPOSIT',
          target.code,
          `Từ chối yêu cầu nạp ${target.code} (${target.userEmail}).`
        );
      }
      return target;
    });

    return jsonNoStore({ deposit, version: state.version });
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể xử lý yêu cầu nạp tiền.'), 400);
  }
}
