import { NextRequest } from 'next/server';
import { ensureAdmin, extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { generateId } from '@/lib/crypto';
import { slugify } from '@/lib/format';
import { appendLog, mutateStore } from '@/lib/store';
import type { VpsPlan } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as Partial<VpsPlan>;
    const name = (body.name || '').trim();
    if (!name) return jsonError('Vui lòng nhập tên gói VPS.', 400);

    const { result: plan, state } = await mutateStore('admin_create_vps', (draft) => {
      const created: VpsPlan = {
        id: generateId('vps'),
        slug: slugify(body.slug || name) || generateId('cloud'),
        name,
        monthlyPrice: Math.max(0, Math.round(Number(body.monthlyPrice || 0))),
        tagline: (body.tagline || '').trim() || 'VPS Cloud NVMe tốc độ cao',
        cpu: (body.cpu || '1 vCPU').trim(),
        ram: (body.ram || '2 GB RAM').trim(),
        ssd: (body.ssd || '30 GB SSD NVMe').trim(),
        osSummary: (body.osSummary || 'Windows / Linux').trim(),
        osOptions:
          Array.isArray(body.osOptions) && body.osOptions.length > 0
            ? body.osOptions
            : ['Ubuntu 22.04 LTS', 'Windows Server 2022', 'Debian 12'],
        bandwidth: (body.bandwidth || 'Không giới hạn').trim(),
        isPopular: Boolean(body.isPopular),
        active: body.active !== false,
        stockCount: Math.max(0, Math.floor(Number(body.stockCount ?? 20))),
        sortOrder: Number(body.sortOrder ?? draft.vpsPlans.length + 1),
      };
      draft.vpsPlans.push(created);
      appendLog(draft, auth.admin.name, 'CREATE_VPS', created.name, `Thêm gói VPS "${created.name}".`);
      return created;
    });

    return jsonNoStore({ plan, version: state.version }, 201);
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể tạo gói VPS.'), 400);
  }
}
