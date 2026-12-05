import { NextRequest } from 'next/server';
import { ensureAdmin, extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { appendLog, mutateStore, syncProductAutoStock } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const { state } = await mutateStore('admin_delete_inventory', (draft) => {
      const idx = draft.inventory.findIndex((item) => item.id === id);
      if (idx === -1) throw new Error('Không tìm thấy mục kho.');
      const [removed] = draft.inventory.splice(idx, 1);
      syncProductAutoStock(draft, removed.productId);
      appendLog(draft, auth.admin.name, 'DELETE_INVENTORY', removed.id, 'Xóa 1 mục khỏi kho key tự động.');
    });
    return jsonNoStore({ ok: true, version: state.version });
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể xóa mục kho.'), 400);
  }
}
