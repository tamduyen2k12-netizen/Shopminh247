import { AdminDashboardClient } from '@/components/admin/AdminDashboardClient';
import { requireAdmin } from '@/lib/auth';
import { getStoreState, toAdminSnapshot } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const admin = await requireAdmin();
  const initialSnapshot = admin ? toAdminSnapshot(await getStoreState()) : null;

  return <AdminDashboardClient initialAdmin={admin} initialSnapshot={initialSnapshot} />;
}
