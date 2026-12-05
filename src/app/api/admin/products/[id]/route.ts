import { NextRequest } from 'next/server';
import { ensureAdmin, extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { slugify } from '@/lib/format';
import { appendLog, mutateStore } from '@/lib/store';
import type { Product } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await request.json()) as Partial<Product>;

    const { result: product, state } = await mutateStore('admin_update_product', (draft) => {
      const target = draft.products.find((p) => p.id === id);
      if (!target) throw new Error('Không tìm thấy sản phẩm.');

      if (typeof body.name === 'string' && body.name.trim()) {
        target.name = body.name.trim();
        if (!body.slug) target.slug = slugify(target.name) || target.slug;
      }
      if (typeof body.slug === 'string' && body.slug.trim()) target.slug = slugify(body.slug);
      if (typeof body.categoryId === 'string' && body.categoryId) target.categoryId = body.categoryId;
      if (body.price !== undefined) target.price = Math.max(0, Math.round(Number(body.price)));
      if (body.originalPrice !== undefined) {
        target.originalPrice = body.originalPrice ? Math.round(Number(body.originalPrice)) : undefined;
      }
      if (body.deliveryType === 'auto' || body.deliveryType === 'manual') {
        target.deliveryType = body.deliveryType;
      }
      if (body.stockCount !== undefined) {
        target.stockCount = Math.max(0, Math.floor(Number(body.stockCount)));
      }
      if (typeof body.isHot === 'boolean') target.isHot = body.isHot;
      if (typeof body.active === 'boolean') target.active = body.active;
      if (body.artworkKey) target.artworkKey = body.artworkKey;
      if (body.imageUrl !== undefined) target.imageUrl = body.imageUrl?.trim() || undefined;
      if (typeof body.shortDescription === 'string') target.shortDescription = body.shortDescription.trim();
      if (typeof body.description === 'string') target.description = body.description.trim();
      if (typeof body.warranty === 'string') target.warranty = body.warranty.trim();
      if (typeof body.durationLabel === 'string') target.durationLabel = body.durationLabel.trim();
      target.updatedAt = new Date().toISOString();

      appendLog(draft, auth.admin.name, 'UPDATE_PRODUCT', target.name, `Cập nhật giá ${target.price.toLocaleString('vi-VN')}₫, kho ${target.stockCount}.`);
      return target;
    });

    return jsonNoStore({ product, version: state.version });
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể cập nhật sản phẩm.'), 400);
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
    const { state } = await mutateStore('admin_delete_product', (draft) => {
      const idx = draft.products.findIndex((p) => p.id === id);
      if (idx === -1) throw new Error('Không tìm thấy sản phẩm.');
      const [removed] = draft.products.splice(idx, 1);
      draft.inventory = draft.inventory.filter((i) => i.productId !== id);
      appendLog(draft, auth.admin.name, 'DELETE_PRODUCT', removed.name, `Đã xóa sản phẩm "${removed.name}".`);
    });
    return jsonNoStore({ ok: true, version: state.version });
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể xóa sản phẩm.'), 400);
  }
}
