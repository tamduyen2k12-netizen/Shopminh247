'use client';

import { useEffect, useState } from 'react';
import {
  Check,
  Download,
  Image as ImageIcon,
  RotateCcw,
  Save,
  Shield,
  Tag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { formatDateTime, formatVnd } from '@/lib/format';
import type {
  AdminStoreSnapshot,
  BannerSlide,
  Coupon,
  DepositRequest,
  PublicUser,
  SiteSettings,
} from '@/lib/types';

export function AdminCouponsTab({
  coupons,
  onMutated,
  onNotify,
}: {
  coupons: Coupon[];
  onMutated: (version?: number) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [form, setForm] = useState({
    code: '',
    type: 'percent' as 'percent' | 'fixed',
    value: 10,
    minOrder: 50000,
    maxUses: 100,
    description: '',
  });

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const json = (await res.json()) as { version?: number; error?: string };
    if (!res.ok) {
      onNotify(json.error || 'Không thể tạo mã.', 'error');
      return;
    }
    setForm({ code: '', type: 'percent', value: 10, minOrder: 50000, maxUses: 100, description: '' });
    onMutated(json.version);
    onNotify('Đã tạo mã giảm giá mới!');
  };

  const toggleActive = async (c: Coupon) => {
    const res = await fetch(`/api/admin/coupons/${c.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !c.active }),
    });
    const json = (await res.json()) as { version?: number };
    if (res.ok) {
      onMutated(json.version);
      onNotify(`Đã ${!c.active ? 'bật' : 'tắt'} mã ${c.code}`);
    }
  };

  const deleteCoupon = async (c: Coupon) => {
    if (!window.confirm(`Xóa mã giảm giá ${c.code}?`)) return;
    const res = await fetch(`/api/admin/coupons/${c.id}`, { method: 'DELETE' });
    const json = (await res.json()) as { version?: number };
    if (res.ok) {
      onMutated(json.version);
      onNotify(`Đã xóa mã ${c.code}`);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-5">
      <form
        onSubmit={createCoupon}
        className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 h-fit"
      >
        <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
          <Tag className="h-4 w-4 text-emerald-600" /> Tạo mã giảm giá
        </h3>
        <input
          type="text"
          required
          value={form.code}
          onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
          placeholder="Mã voucher (VD: SALE247)"
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold uppercase"
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            value={form.type}
            onChange={(e) =>
              setForm({ ...form, type: e.target.value as 'percent' | 'fixed' })
            }
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          >
            <option value="percent">Giảm theo %</option>
            <option value="fixed">Giảm tiền mặt (₫)</option>
          </select>
          <input
            type="number"
            min={1}
            required
            value={form.value}
            onChange={(e) => setForm({ ...form, value: Number(e.target.value) })}
            placeholder="Giá trị"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] text-slate-500 mb-0.5">Đơn tối thiểu</label>
            <input
              type="number"
              min={0}
              value={form.minOrder}
              onChange={(e) => setForm({ ...form, minOrder: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-0.5">Giới hạn lượt</label>
            <input
              type="number"
              min={1}
              value={form.maxUses}
              onChange={(e) => setForm({ ...form, maxUses: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
        </div>
        <input
          type="text"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Mô tả ngắn..."
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
        <button
          type="submit"
          className="w-full rounded-xl bg-[#1F2D3D] py-2.5 text-xs font-bold text-white hover:bg-[#111827]"
        >
          Tạo mã giảm giá
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden h-fit">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Mã</th>
              <th className="px-4 py-3 font-semibold">Mức giảm</th>
              <th className="px-4 py-3 font-semibold">Đã dùng</th>
              <th className="px-4 py-3 font-semibold">Trạng thái</th>
              <th className="px-4 py-3 font-semibold text-right">Xóa</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3">
                  <span className="rounded bg-slate-900 px-2 py-0.5 font-mono font-bold text-white">
                    {c.code}
                  </span>
                  <p className="mt-1 text-[11px] text-slate-500">{c.description}</p>
                </td>
                <td className="px-4 py-3 font-bold text-emerald-700">
                  {c.type === 'percent' ? `-${c.value}%` : `-${formatVnd(c.value)}`}
                  <span className="block text-[10.5px] font-normal text-slate-500">
                    Đơn từ {formatVnd(c.minOrder)}
                  </span>
                </td>
                <td className="px-4 py-3 font-semibold text-slate-700">
                  {c.usedCount} / {c.maxUses}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => void toggleActive(c)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      c.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {c.active ? 'Đang chạy' : 'Tạm dừng'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => void deleteCoupon(c)}
                    className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminBannersTab({
  banners,
  onMutated,
  onNotify,
}: {
  banners: BannerSlide[];
  onMutated: (version?: number) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [form, setForm] = useState({
    title: '',
    subtitle: '',
    badge: 'ƯU ĐÃI MỚI',
    ctaText: 'Xem ngay',
    ctaLink: '#san-pham-hot',
    theme: 'cursor' as BannerSlide['theme'],
    imageUrl: '',
    highlightsText: 'Giao tự động 24/7\nBảo hành 1-1\nGiá sinh viên',
  });

  const createBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/banners', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        highlights: form.highlightsText
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    const json = (await res.json()) as { version?: number; error?: string };
    if (!res.ok) {
      onNotify(json.error || 'Không thể tạo banner.', 'error');
      return;
    }
    setForm({
      title: '',
      subtitle: '',
      badge: 'ƯU ĐÃI MỚI',
      ctaText: 'Xem ngay',
      ctaLink: '#san-pham-hot',
      theme: 'cursor',
      imageUrl: '',
      highlightsText: 'Giao tự động 24/7\nBảo hành 1-1\nGiá sinh viên',
    });
    onMutated(json.version);
    onNotify('Đã thêm banner quảng cáo & đồng bộ lên trang chủ!');
  };

  const toggleBanner = async (b: BannerSlide) => {
    const res = await fetch(`/api/admin/banners/${b.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !b.active }),
    });
    const json = (await res.json()) as { version?: number };
    if (res.ok) {
      onMutated(json.version);
      onNotify(`Đã ${!b.active ? 'hiển thị' : 'ẩn'} banner "${b.title}"`);
    }
  };

  const deleteBanner = async (b: BannerSlide) => {
    if (!window.confirm(`Xóa banner "${b.title}"?`)) return;
    const res = await fetch(`/api/admin/banners/${b.id}`, { method: 'DELETE' });
    const json = (await res.json()) as { version?: number };
    if (res.ok) {
      onMutated(json.version);
      onNotify(`Đã xóa banner "${b.title}"`);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-5">
      <form
        onSubmit={createBanner}
        className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 h-fit"
      >
        <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
          <ImageIcon className="h-4 w-4 text-sky-600" /> Thêm slide Banner Hero
        </h3>
        <input
          type="text"
          required
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="Tiêu đề lớn (VD: CLAUDE PRO)"
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
        <input
          type="text"
          value={form.subtitle}
          onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
          placeholder="Phụ đề banner..."
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={form.badge}
            onChange={(e) => setForm({ ...form, badge: e.target.value })}
            placeholder="Nhãn góc"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <select
            value={form.theme}
            onChange={(e) =>
              setForm({ ...form, theme: e.target.value as BannerSlide['theme'] })
            }
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          >
            <option value="cursor">Theme Cursor Dark</option>
            <option value="antigravity">Theme Antigravity</option>
            <option value="vps">Theme VPS Cloud</option>
            <option value="custom">Ảnh nền URL riêng</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={form.ctaText}
            onChange={(e) => setForm({ ...form, ctaText: e.target.value })}
            placeholder="Nút CTA"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={form.ctaLink}
            onChange={(e) => setForm({ ...form, ctaLink: e.target.value })}
            placeholder="#san-pham-hot"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
        </div>
        <input
          type="url"
          value={form.imageUrl}
          onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
          placeholder="URL ảnh nền tùy chọn (https://...)"
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
        <textarea
          rows={3}
          value={form.highlightsText}
          onChange={(e) => setForm({ ...form, highlightsText: e.target.value })}
          placeholder="Mỗi dòng 1 điểm nổi bật (tối đa 5 dòng)"
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
        <button
          type="submit"
          className="w-full rounded-xl bg-[#1F2D3D] py-2.5 text-xs font-bold text-white hover:bg-[#111827]"
        >
          Thêm Banner
        </button>
      </form>

      <div className="space-y-3">
        {banners.map((b) => (
          <div
            key={b.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="rounded bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white">
                  {b.badge}
                </span>
                <h4 className="text-sm font-extrabold text-slate-900">{b.title}</h4>
              </div>
              <p className="mt-1 text-xs text-slate-500">{b.subtitle}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void toggleBanner(b)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  b.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {b.active ? 'Đang hiện' : 'Đang ẩn'}
              </button>
              <button
                type="button"
                onClick={() => void deleteBanner(b)}
                className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminUsersAndDepositsTab({
  users,
  deposits,
  onMutated,
  onNotify,
}: {
  users: PublicUser[];
  deposits: DepositRequest[];
  onMutated: (version?: number) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const processDeposit = async (dep: DepositRequest, status: 'approved' | 'rejected') => {
    const res = await fetch(`/api/admin/deposits/${dep.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const json = (await res.json()) as { version?: number; error?: string };
    if (!res.ok) {
      onNotify(json.error || 'Không thể xử lý nạp tiền.', 'error');
      return;
    }
    onMutated(json.version);
    onNotify(
      status === 'approved'
        ? `Đã duyệt cộng ${formatVnd(dep.amount)} vào ví ${dep.userEmail}!`
        : `Đã từ chối lệnh nạp ${dep.code}.`
    );
  };

  const adjustBalance = async (user: PublicUser, delta: number) => {
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ balanceDelta: delta }),
    });
    const json = (await res.json()) as { version?: number; error?: string };
    if (!res.ok) {
      onNotify(json.error || 'Không thể điều chỉnh số dư.', 'error');
      return;
    }
    onMutated(json.version);
    onNotify(`Đã cộng ${formatVnd(delta)} cho ${user.email}!`);
  };

  const toggleRole = async (user: PublicUser) => {
    const nextRole = user.role === 'admin' ? 'customer' : 'admin';
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: nextRole }),
    });
    const json = (await res.json()) as { version?: number; error?: string };
    if (!res.ok) {
      onNotify(json.error || 'Không thể đổi quyền.', 'error');
      return;
    }
    onMutated(json.version);
    onNotify(`Đã đổi quyền ${user.email} thành ${nextRole}.`);
  };

  return (
    <div className="space-y-6">
      {/* Deposits */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Wallet className="h-4 w-4 text-emerald-600" />
            Yêu cầu nạp tiền VietQR ({deposits.filter((d) => d.status === 'pending').length} chờ duyệt)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã nạp</th>
                <th className="px-4 py-3 font-semibold">Khách hàng</th>
                <th className="px-4 py-3 font-semibold">Số tiền</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-right">Duyệt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {deposits.map((dep) => (
                <tr key={dep.id}>
                  <td className="px-4 py-3 font-mono font-bold text-slate-900">
                    {dep.code}
                    <span className="block text-[10.5px] font-sans font-normal text-slate-400">
                      {formatDateTime(dep.createdAt)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-800">{dep.userName}</p>
                    <p className="text-[11px] text-slate-500">{dep.userEmail}</p>
                  </td>
                  <td className="px-4 py-3 font-extrabold text-emerald-700">
                    +{formatVnd(dep.amount)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        dep.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-700'
                          : dep.status === 'rejected'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {dep.status === 'approved'
                        ? 'Đã duyệt'
                        : dep.status === 'rejected'
                          ? 'Từ chối'
                          : 'Chờ duyệt'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {dep.status === 'pending' ? (
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => void processDeposit(dep, 'approved')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <Check className="h-3.5 w-3.5" /> Duyệt & Cộng
                        </button>
                        <button
                          type="button"
                          onClick={() => void processDeposit(dep, 'rejected')}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50"
                        >
                          <X className="h-3.5 w-3.5" /> Từ chối
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-400">Đã xử lý</span>
                    )}
                  </td>
                </tr>
              ))}
              {deposits.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Chưa có yêu cầu nạp tiền nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-extrabold text-slate-900">
            Danh sách tài khoản thành viên ({users.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Thành viên</th>
                <th className="px-4 py-3 font-semibold">Vai trò</th>
                <th className="px-4 py-3 font-semibold">Số dư ví</th>
                <th className="px-4 py-3 font-semibold text-right">Cộng tiền nhanh / Quyền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{u.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {u.email} • {u.phone}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        u.role === 'admin'
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      <Shield className="h-3 w-3" />
                      {u.role === 'admin' ? 'Admin' : 'Khách hàng'}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-extrabold text-emerald-700">
                    {formatVnd(u.balance)}
                  </td>
                  <td className="px-4 py-3 text-right space-x-1.5">
                    <button
                      type="button"
                      onClick={() => void adjustBalance(u, 100000)}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                    >
                      +100k
                    </button>
                    <button
                      type="button"
                      onClick={() => void adjustBalance(u, 500000)}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                    >
                      +500k
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleRole(u)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Đổi quyền
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminSettingsTab({
  state,
  onMutated,
  onNotify,
}: {
  state: AdminStoreSnapshot;
  onMutated: (version?: number) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [form, setForm] = useState<SiteSettings>(state.settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(state.settings);
  }, [state.settings]);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = (await res.json()) as { version?: number; error?: string };
      if (!res.ok) {
        onNotify(json.error || 'Không thể lưu cài đặt.', 'error');
        return;
      }
      onMutated(json.version);
      onNotify('Đã lưu cài đặt Shopminh247 & đồng bộ ngay lập tức lên trang bán hàng!');
    } finally {
      setSaving(false);
    }
  };

  const downloadBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shopminh247-backup-v${state.version}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Đã tải xuống bản sao lưu JSON!');
  };

  const resetDemo = async () => {
    if (!window.confirm('Khôi phục toàn bộ sản phẩm, đơn hàng & cài đặt về dữ liệu mẫu ban đầu?')) {
      return;
    }
    const res = await fetch('/api/admin/backup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reset_demo' }),
    });
    const json = (await res.json()) as { version?: number };
    if (res.ok) {
      onMutated(json.version);
      onNotify('Đã khôi phục dữ liệu mẫu Shopminh247!');
    }
  };

  return (
    <form onSubmit={saveSettings} className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900">Thương hiệu & Giao diện Hero</h3>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Tên cửa hàng</label>
            <input
              type="text"
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Nhãn Hero Badge</label>
            <input
              type="text"
              value={form.heroBadge}
              onChange={(e) => setForm({ ...form, heroBadge: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Tiêu đề chính Hero</label>
            <textarea
              rows={2}
              value={form.heroTitle}
              onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Mô tả phụ Hero</label>
            <textarea
              rows={2}
              value={form.heroSubtitle}
              onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Thanh thông báo đầu trang</label>
            <input
              type="text"
              value={form.announcementText}
              onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div className="flex flex-wrap gap-5 pt-1 text-xs font-semibold text-slate-700">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.announcementActive}
                onChange={(e) => setForm({ ...form, announcementActive: e.target.checked })}
              />
              Bật thanh thông báo
            </label>
            <label className="inline-flex items-center gap-2 text-amber-700">
              <input
                type="checkbox"
                checked={form.maintenanceMode}
                onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })}
              />
              Bật chế độ bảo trì
            </label>
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900">
              Cấu hình Ngân hàng VietQR (Tự động tạo QR)
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mã BIN Ngân hàng</label>
                <input
                  type="text"
                  value={form.bankBin}
                  onChange={(e) => setForm({ ...form, bankBin: e.target.value })}
                  placeholder="970422 (MB Bank)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tên ngân hàng</label>
                <input
                  type="text"
                  value={form.bankName}
                  onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Số tài khoản</label>
                <input
                  type="text"
                  value={form.bankAccountNo}
                  onChange={(e) => setForm({ ...form, bankAccountNo: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tên chủ tài khoản</label>
                <input
                  type="text"
                  value={form.bankAccountName}
                  onChange={(e) => setForm({ ...form, bankAccountName: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs uppercase"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900">Kênh liên hệ & Chân trang</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={form.zaloUrl}
                onChange={(e) => setForm({ ...form, zaloUrl: e.target.value })}
                placeholder="Link Zalo"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={form.telegramUrl}
                onChange={(e) => setForm({ ...form, telegramUrl: e.target.value })}
                placeholder="Link Telegram"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="email"
                value={form.supportEmail}
                onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                placeholder="Email hỗ trợ"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={form.workingHours}
                onChange={(e) => setForm({ ...form, workingHours: e.target.value })}
                placeholder="Giờ làm việc"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={downloadBackup}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" /> Xuất sao lưu JSON
          </button>
          <button
            type="button"
            onClick={() => void resetDemo()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Khôi phục dữ liệu mẫu
          </button>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1F2D3D] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#111827] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Đang lưu...' : 'Lưu cài đặt & Đồng bộ ngay'}
        </button>
      </div>
    </form>
  );
}
