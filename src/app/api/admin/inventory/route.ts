import { NextRequest } from 'next/server';
import { ensureAdmin, extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { generateId } from '@/lib/crypto';
import { appendLog, mutateStore, syncProductAutoStock } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      productId?: string;
      lines?: string;
      note?: string;
    };
    const productId = (body.productId || '').trim();
    const items = (body.lines || '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (!productId || items.length === 0) {
      return jsonError('Vui lòng chọn sản phẩm và nhập ít nhất 1 dòng tài khoản / key.', 400);
    }

    const { result: addedCount, state } = await mutateStore('admin_add_inventory', (draft) => {
      const product = draft.products.find((p) => p.id === productId);
      if (!product) throw new Error('Sản phẩm không tồn tại.');

      const now = new Date().toISOString();
      for (const payload of items) {
        draft.inventory.unshift({
          id: generateId('inv'),
          productId,
          payload,
          note: body.note?.trim() || undefined,
          status: 'available',
          createdAt: now,
        });
      }
      product.deliveryType = 'auto';
      syncProductAutoStock(draft, productId);
      appendLog(
        draft,
        auth.admin.name,
        'ADD_INVENTORY',
        product.name,
        `Nhập kho ${items.length} key/tài khoản tự động cho "${product.name}".`
      );
      return items.length;
    });

    return jsonNoStore({ addedCount, version: state.version }, 201);
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể nhập kho.'), 400);
  }
}
