import { NextRequest } from 'next/server';
import { ensureAdmin, extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { appendLog, mutateStore, toPublicUser } from '@/lib/store';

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
      balanceDelta?: number;
      balance?: number;
      role?: 'admin' | 'customer';
    };

    const { result: user, state } = await mutateStore('admin_update_user', (draft) => {
      const target = draft.users.find((u) => u.id === id);
      if (!target) throw new Error('Không tìm thấy người dùng.');

      if (typeof body.balanceDelta === 'number' && Number.isFinite(body.balanceDelta)) {
        target.balance = Math.max(0, Math.round(target.balance + body.balanceDelta));
        appendLog(
          draft,
          auth.admin.name,
          'ADJUST_BALANCE',
          target.email,
          `Điều chỉnh số dư ${body.balanceDelta >= 0 ? '+' : ''}${body.balanceDelta.toLocaleString('vi-VN')}₫ -> ${target.balance.toLocaleString('vi-VN')}₫.`
        );
      } else if (typeof body.balance === 'number' && Number.isFinite(body.balance)) {
        target.balance = Math.max(0, Math.round(body.balance));
        appendLog(
          draft,
          auth.admin.name,
          'SET_BALANCE',
          target.email,
          `Đặt số dư mới: ${target.balance.toLocaleString('vi-VN')}₫.`
        );
      }

      if (body.role === 'admin' || body.role === 'customer') {
        if (target.id === auth.admin.id && body.role !== 'admin') {
          throw new Error('Không thể tự hạ quyền tài khoản Quản trị viên đang đăng nhập.');
        }
        target.role = body.role;
      }

      return toPublicUser(target);
    });

    return jsonNoStore({ user, version: state.version });
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể cập nhật khách hàng.'), 400);
  }
}
