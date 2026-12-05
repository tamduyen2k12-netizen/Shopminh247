import { NextRequest } from 'next/server';
import { ensureAdmin, extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { generateId } from '@/lib/crypto';
import { slugify } from '@/lib/format';
import { appendLog, mutateStore } from '@/lib/store';
import type { DeliveryType, Product, ProductArtworkKey } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as Partial<Product>;
    const name = (body.name || '').trim();
    const categoryId = (body.categoryId || '').trim();
    const price = Math.max(0, Math.round(Number(body.price || 0)));

    if (!name || !categoryId) {
      return jsonError('Vui lòng nhập tên sản phẩm và chọn danh mục.', 400);
    }

    const { result: product, state } = await mutateStore('admin_create_product', (draft) => {
      const now = new Date().toISOString();
      const created: Product = {
        id: generateId('prod'),
        slug: slugify(body.slug || name) || generateId('sp'),
        name,
        categoryId,
        price,
        originalPrice: body.originalPrice ? Math.max(price, Math.round(Number(body.originalPrice))) : undefined,
        deliveryType: (body.deliveryType === 'manual' ? 'manual' : 'auto') as DeliveryType,
        stockCount: Math.max(0, Math.floor(Number(body.stockCount ?? 0))),
        soldCount: Math.max(0, Math.floor(Number(body.soldCount ?? 0))),
        isHot: Boolean(body.isHot),
        active: body.active !== false,
        artworkKey: (body.artworkKey || 'custom') as ProductArtworkKey,
        imageUrl: body.imageUrl?.trim() || undefined,
        shortDescription: (body.shortDescription || '').trim() || 'Kích hoạt nhanh, bảo hành uy tín.',
        description: (body.description || '').trim() || name,
        warranty: (body.warranty || '').trim() || 'Bảo hành 1 đổi 1 suốt thời gian sử dụng',
        durationLabel: (body.durationLabel || '').trim() || '30 ngày',
        createdAt: now,
        updatedAt: now,
      };
      draft.products.unshift(created);
      appendLog(draft, auth.admin.name, 'CREATE_PRODUCT', created.name, `Thêm sản phẩm mới (${price.toLocaleString('vi-VN')}₫).`);
      return created;
    });

    return jsonNoStore({ product, version: state.version }, 201);
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể tạo sản phẩm.'), 400);
  }
}
