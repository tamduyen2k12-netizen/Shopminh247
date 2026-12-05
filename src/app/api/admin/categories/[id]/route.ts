import { NextRequest } from 'next/server';
import { ensureAdmin, extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { slugify } from '@/lib/format';
import { appendLog, mutateStore } from '@/lib/store';
import type { Category } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await request.json()) as Partial<Category>;

    const { result: category, state } = await mutateStore('admin_update_category', (draft) => {
      const target = draft.categories.find((c) => c.id === id);
      if (!target) throw new Error('Không tìm thấy danh mục.');
      if (typeof body.name === 'string' && body.name.trim()) {
        target.name = body.name.trim();
        target.slug = slugify(body.slug || target.name) || target.slug;
      }
      if (body.iconKey) target.iconKey = body.iconKey;
      if (typeof body.description === 'string') target.description = body.description.trim();
      if (body.sortOrder !== undefined) target.sortOrder = Number(body.sortOrder);
      if (typeof body.active === 'boolean') target.active = body.active;
      appendLog(draft, auth.admin.name, 'UPDATE_CATEGORY', target.name, `Cập nhật danh mục "${target.name}".`);
      return target;
    });

    return jsonNoStore({ category, version: state.version });
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể cập nhật danh mục.'), 400);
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
    const { state } = await mutateStore('admin_delete_category', (draft) => {
      const idx = draft.categories.findIndex((c) => c.id === id);
      if (idx === -1) throw new Error('Không tìm thấy danh mục.');
      const [removed] = draft.categories.splice(idx, 1);
      appendLog(draft, auth.admin.name, 'DELETE_CATEGORY', removed.name, `Xóa danh mục "${removed.name}".`);
    });
    return jsonNoStore({ ok: true, version: state.version });
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể xóa danh mục.'), 400);
  }
}
