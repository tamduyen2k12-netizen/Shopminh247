import { NextRequest } from 'next/server';
import { ensureAdmin, extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { slugify } from '@/lib/format';
import { appendLog, mutateStore } from '@/lib/store';
import type { VpsPlan } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await request.json()) as Partial<VpsPlan>;

    const { result: plan, state } = await mutateStore('admin_update_vps', (draft) => {
      const target = draft.vpsPlans.find((v) => v.id === id);
      if (!target) throw new Error('Không tìm thấy gói VPS.');
      if (typeof body.name === 'string' && body.name.trim()) {
        target.name = body.name.trim();
        target.slug = slugify(body.slug || target.name) || target.slug;
      }
      if (body.monthlyPrice !== undefined) target.monthlyPrice = Math.max(0, Math.round(Number(body.monthlyPrice)));
      if (typeof body.tagline === 'string') target.tagline = body.tagline.trim();
      if (typeof body.cpu === 'string') target.cpu = body.cpu.trim();
      if (typeof body.ram === 'string') target.ram = body.ram.trim();
      if (typeof body.ssd === 'string') target.ssd = body.ssd.trim();
      if (typeof body.osSummary === 'string') target.osSummary = body.osSummary.trim();
      if (Array.isArray(body.osOptions) && body.osOptions.length > 0) target.osOptions = body.osOptions;
      if (typeof body.bandwidth === 'string') target.bandwidth = body.bandwidth.trim();
      if (typeof body.isPopular === 'boolean') target.isPopular = body.isPopular;
      if (typeof body.active === 'boolean') target.active = body.active;
      if (body.stockCount !== undefined) target.stockCount = Math.max(0, Math.floor(Number(body.stockCount)));
      if (body.sortOrder !== undefined) target.sortOrder = Number(body.sortOrder);
      appendLog(draft, auth.admin.name, 'UPDATE_VPS', target.name, `Cập nhật gói VPS "${target.name}".`);
      return target;
    });

    return jsonNoStore({ plan, version: state.version });
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể cập nhật gói VPS.'), 400);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const { state } = await mutateStore('admin_delete_vps', (draft) => {
      const idx = draft.vpsPlans.findIndex((v) => v.id === id);
      if (idx === -1) throw new Error('Không tìm thấy gói VPS.');
      const [removed] = draft.vpsPlans.splice(idx, 1);
      appendLog(draft, auth.admin.name, 'DELETE_VPS', removed.name, `Xóa gói VPS "${removed.name}".`);
    });
    return jsonNoStore({ ok: true, version: state.version });
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể xóa gói VPS.'), 400);
  }
}
