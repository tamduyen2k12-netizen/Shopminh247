import { StorefrontClient } from '@/components/storefront/StorefrontClient';
import { getCurrentUser } from '@/lib/auth';
import { getStoreState, toPublicSnapshot } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [state, user] = await Promise.all([getStoreState(), getCurrentUser()]);
  const initialStore = toPublicSnapshot(state);

  return <StorefrontClient initialStore={initialStore} initialUser={user} />;
}
