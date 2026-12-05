import { NextRequest } from 'next/server';
import { ensureAdmin, jsonNoStore } from '@/lib/api-helpers';
import { getStoreState, toAdminSnapshot } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  const state = await getStoreState();
  const sinceParam = request.nextUrl.searchParams.get('since');
  if (sinceParam !== null) {
    const sinceVersion = Number(sinceParam);
    if (Number.isFinite(sinceVersion) && sinceVersion === state.version) {
      return jsonNoStore({ unchanged: true, version: state.version, updatedAt: state.updatedAt });
    }
  }
  return jsonNoStore(toAdminSnapshot(state));
}
