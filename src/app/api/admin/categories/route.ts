import { NextRequest } from 'next/server';
import { ensureAdmin, extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { generateId } from '@/lib/crypto';
import { slugify } from '@/lib/format';
import { appendLog, mutateStore } from '@/lib/store';
import type { Category, ProductArtworkKey } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as Partial<Category>;
    const name = (body.name || '').trim();
    if (!name) return jsonError('Vui lòng nhập tên danh mục.', 400);

    const { result: category, state } = await mutateStore('admin_create_category', (draft) => {
      const created: Category = {
        id: generateId('cat'),
        slug: slugify(body.slug || name) || generateId('dm'),
        name,
        iconKey: (body.iconKey || 'chatgpt') as ProductArtworkKey,
        description: (body.description || '').trim(),
        sortOrder: Number(body.sortOrder ?? draft.categories.length + 1),
        active: body.active !== false,
      };
      draft.categories.push(created);
      appendLog(draft, auth.admin.name, 'CREATE_CATEGORY', created.name, `Tạo danh mục "${created.name}".`);
      return created;
    });

    return jsonNoStore({ category, version: state.version }, 201);
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể tạo danh mục.'), 400);
  }
}
