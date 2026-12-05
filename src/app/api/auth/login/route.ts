import { NextRequest } from 'next/server';
import { jsonError, jsonNoStore } from '@/lib/api-helpers';
import { setSessionCookie } from '@/lib/auth';
import { verifyPassword } from '@/lib/crypto';
import { getStoreState, toPublicUser } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';

    if (!email || !password) {
      return jsonError('Vui lòng nhập email và mật khẩu.', 400);
    }

    const state = await getStoreState();
    const user = state.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return jsonError('Email hoặc mật khẩu không chính xác.', 401);
    }

    await setSessionCookie({ id: user.id, email: user.email, role: user.role });
    return jsonNoStore({ user: toPublicUser(user) });
  } catch {
    return jsonError('Không thể xử lý đăng nhập.', 400);
  }
}
