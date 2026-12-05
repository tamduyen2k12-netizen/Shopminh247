import { NextRequest } from 'next/server';
import { ensureAdmin, extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { appendLog, mutateStore } from '@/lib/store';
import type { BannerSlide } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await request.json()) as Partial<BannerSlide>;
    const { result: banner, state } = await mutateStore('admin_update_banner', (draft) => {
      const target = draft.banners.find((b) => b.id === id);
      if (!target) throw new Error('Không tìm thấy banner.');
      if (typeof body.title === 'string' && body.title.trim()) target.title = body.title.trim();
      if (typeof body.subtitle === 'string') target.subtitle = body.subtitle.trim();
      if (typeof body.badge === 'string') target.badge = body.badge.trim();
      if (typeof body.ctaText === 'string') target.ctaText = body.ctaText.trim();
      if (typeof body.ctaLink === 'string') target.ctaLink = body.ctaLink.trim();
      if (body.theme) target.theme = body.theme;
      if (body.imageUrl !== undefined) target.imageUrl = body.imageUrl?.trim() || undefined;
      if (Array.isArray(body.highlights)) target.highlights = body.highlights.filter(Boolean);
      if (typeof body.active === 'boolean') target.active = body.active;
      if (body.sortOrder !== undefined) target.sortOrder = Number(body.sortOrder);
      appendLog(draft, auth.admin.name, 'UPDATE_BANNER', target.title, `Cập nhật banner "${target.title}".`);
      return target;
    });
    return jsonNoStore({ banner, version: state.version });
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể cập nhật banner.'), 400);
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
    const { state } = await mutateStore('admin_delete_banner', (draft) => {
      const idx = draft.banners.findIndex((b) => b.id === id);
      if (idx === -1) throw new Error('Không tìm thấy banner.');
      const [removed] = draft.banners.splice(idx, 1);
      appendLog(draft, auth.admin.name, 'DELETE_BANNER', removed.title, `Xóa banner "${removed.title}".`);
    });
    return jsonNoStore({ ok: true, version: state.version });
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể xóa banner.'), 400);
  }
}
