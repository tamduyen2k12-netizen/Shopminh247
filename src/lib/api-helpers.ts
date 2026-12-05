import { NextResponse } from 'next/server';
import { requireAdmin } from './auth';
import type { PublicUser } from './types';

export function jsonNoStore(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  });
}

export function jsonError(message: string, status = 400): NextResponse {
  return jsonNoStore({ error: message }, status);
}

export async function ensureAdmin(): Promise<
  { ok: true; admin: PublicUser } | { ok: false; response: NextResponse }
> {
  const admin = await requireAdmin();
  if (!admin) {
    return {
      ok: false,
      response: jsonError('Bạn cần đăng nhập quyền Quản trị viên để thực hiện thao tác này.', 403),
    };
  }
  return { ok: true, admin };
}

export function extractErrorMessage(err: unknown, fallback = 'Đã xảy ra lỗi hệ thống.'): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}
