import { NextRequest } from 'next/server';
import { extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { setSessionCookie } from '@/lib/auth';
import { generateId, hashPassword } from '@/lib/crypto';
import { appendLog, mutateStore, toPublicUser } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      phone?: string;
      password?: string;
    };
    const name = (body.name || '').trim();
    const email = (body.email || '').trim().toLowerCase();
    const phone = (body.phone || '').trim();
    const password = body.password || '';

    if (!name || !email || !phone) {
      return jsonError('Vui lòng nhập đầy đủ họ tên, email và số điện thoại.', 400);
    }
    if (!email.includes('@')) {
      return jsonError('Địa chỉ email không hợp lệ.', 400);
    }
    if (password.length < 6) {
      return jsonError('Mật khẩu cần tối thiểu 6 ký tự.', 400);
    }

    const { result: newUser } = await mutateStore('register_user', (state) => {
      if (state.users.some((u) => u.email.toLowerCase() === email)) {
        throw new Error('Email này đã được đăng ký tài khoản.');
      }
      const user = {
        id: generateId('usr'),
        name,
        email,
        phone,
        passwordHash: hashPassword(password),
        role: 'customer' as const,
        balance: 0,
        createdAt: new Date().toISOString(),
      };
      state.users.push(user);
      appendLog(state, name, 'REGISTER', email, `Khách hàng mới đăng ký: ${name} (${email}).`);
      return user;
    });

    await setSessionCookie({ id: newUser.id, email: newUser.email, role: newUser.role });
    return jsonNoStore({ user: toPublicUser(newUser) }, 201);
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể đăng ký tài khoản.'), 400);
  }
}
