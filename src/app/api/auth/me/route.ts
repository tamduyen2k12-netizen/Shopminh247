import { getCurrentUser } from '@/lib/auth';
import { jsonNoStore } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  return jsonNoStore({ user });
}
