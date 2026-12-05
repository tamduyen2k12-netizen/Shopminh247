import { NextRequest } from 'next/server';
import { ensureAdmin, extractErrorMessage, jsonError, jsonNoStore } from '@/lib/api-helpers';
import { generateId } from '@/lib/crypto';
import { appendLog, mutateStore } from '@/lib/store';
import type { BannerSlide } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const auth = await ensureAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as Partial<BannerSlide>;
    const title = (body.title || '').trim();
    if (!title) return jsonError('Vui lòng nhập tiêu đề banner.', 400);

    const { result: banner, state } = await mutateStore('admin_create_banner', (draft) => {
      const created: BannerSlide = {
        id: generateId('bnr'),
        title,
        subtitle: (body.subtitle || '').trim(),
        badge: (body.badge || 'NỔI BẬT').trim(),
        ctaText: (body.ctaText || 'Khám phá ngay').trim(),
        ctaLink: (body.ctaLink || '#san-pham-hot').trim(),
        theme: body.theme || 'cursor',
        imageUrl: body.imageUrl?.trim() || undefined,
        highlights: Array.isArray(body.highlights)
          ? body.highlights.filter(Boolean)
          : ['Giao tự động 24/7', 'Bảo hành 1-1', 'Giá sinh viên'],
        active: body.active !== false,
        sortOrder: Number(body.sortOrder ?? draft.banners.length + 1),
      };
      draft.banners.push(created);
      appendLog(draft, auth.admin.name, 'CREATE_BANNER', created.title, `Thêm banner "${created.title}".`);
      return created;
    });
    return jsonNoStore({ banner, version: state.version }, 201);
  } catch (err) {
    return jsonError(extractErrorMessage(err, 'Không thể tạo banner.'), 400);
  }
}
