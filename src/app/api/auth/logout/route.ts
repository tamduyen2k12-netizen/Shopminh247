import { clearSessionCookie } from '@/lib/auth';
import { jsonNoStore } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function POST() {
  await clearSessionCookie();
  return jsonNoStore({ ok: true });
}
