'use client';

import { useState } from 'react';
import { Edit3, Flame, KeyRound, Plus, Server, Trash2, X } from 'lucide-react';
import { CategoryMiniIcon } from '@/components/BrandArtwork';
import { formatDateTime, formatVnd } from '@/lib/format';
import type {
  Category,
  DeliveryType,
  DigitalInventoryItem,
  Product,
  ProductArtworkKey,
  VpsPlan,
} from '@/lib/types';

const ARTWORK_OPTIONS: Array<{ value: ProductArtworkKey; label: string }> = [
  { value: 'antigravity', label: 'Gemini / Antigravity' },
  { value: 'cursor', label: 'Cursor Now' },
  { value: 'codex', label: 'API-CODEX Cloud' },
  { value: 'capcut', label: 'CapCut Pro' },
  { value: 'chatgpt', label: 'ChatGPT Plus' },
  { value: 'canva', label: 'Canva Pro' },
  { value: 'custom', label: 'Mặc định / URL ảnh riêng' },
];

export function AdminProductsTab({
  products,
  categories,
  onMutated,
  onNotify,
}: {
  products: Product[];
  categories: Category[];
  onMutated: (version?: number) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    categoryId: categories[0]?.id || '',
    price: 99000,
    originalPrice: 0,
    deliveryType: 'auto' as DeliveryType,
    stockCount: 10,
    isHot: true,
    active: true,
    artworkKey: 'antigravity' as ProductArtworkKey,
    imageUrl: '',
    shortDescription: '',
    description: '',
    warranty: 'Bảo hành 1 đổi 1 suốt thời gian sử dụng',
    durationLabel: '30 ngày',
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      categoryId: categories[0]?.id || '',
      price: 99000,
      originalPrice: 129000,
      deliveryType: 'auto',
      stockCount: 10,
      isHot: true,
      active: true,
      artworkKey: 'antigravity',
      imageUrl: '',
      shortDescription: '',
      description: '',
      warranty: 'Bảo hành 1 đổi 1 suốt thời gian sử dụng',
      durationLabel: '30 ngày',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      categoryId: p.categoryId,
      price: p.price,
      originalPrice: p.originalPrice || 0,
      deliveryType: p.deliveryType,
      stockCount: p.stockCount,
      isHot: p.isHot,
      active: p.active,
      artworkKey: p.artworkKey,
      imageUrl: p.imageUrl || '',
      shortDescription: p.shortDescription,
      description: p.description,
      warranty: p.warranty,
      durationLabel: p.durationLabel,
    });
    setModalOpen(true);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/admin/products/${editing.id}` : '/api/admin/products';
      const method = editing ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          originalPrice: form.originalPrice > form.price ? form.originalPrice : undefined,
        }),
      });
      const json = (await res.json()) as { version?: number; error?: string };
      if (!res.ok) {
        onNotify(json.error || 'Không thể lưu sản phẩm.', 'error');
        return;
      }
      onMutated(json.version);
      onNotify(editing ? 'Đã cập nhật sản phẩm & đồng bộ ngay!' : 'Đã thêm sản phẩm mới lên Shopminh247!');
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const quickToggle = async (p: Product, patch: Partial<Product>) => {
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const json = (await res.json()) as { version?: number; error?: string };
    if (!res.ok) {
      onNotify(json.error || 'Lỗi cập nhật.', 'error');
      return;
    }
    onMutated(json.version);
    onNotify(`Đã cập nhật "${p.name}"`);
  };

  const deleteProduct = async (p: Product) => {
    if (!window.confirm(`Xác nhận xóa sản phẩm "${p.name}"?`)) return;
    const res = await fetch(`/api/admin/products/${p.id}`, { method: 'DELETE' });
    const json = (await res.json()) as { version?: number; error?: string };
    if (!res.ok) {
      onNotify(json.error || 'Không thể xóa.', 'error');
      return;
    }
    onMutated(json.version);
    onNotify(`Đã xóa "${p.name}"`);
  };

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm tên sản phẩm..."
          className="w-full sm:w-72 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs focus:border-slate-900 focus:outline-none"
        />
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F2D3D] px-4 py-2 text-xs font-bold text-white hover:bg-[#111827]"
        >
          <Plus className="h-4 w-4" /> Thêm sản phẩm mới
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Sản phẩm</th>
                <th className="px-4 py-3 font-semibold">Danh mục</th>
                <th className="px-4 py-3 font-semibold">Giá bán</th>
                <th className="px-4 py-3 font-semibold">Giao hàng / Kho</th>
                <th className="px-4 py-3 font-semibold">Hot / Hiển thị</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => {
                const cat = categories.find((c) => c.id === p.categoryId);
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <CategoryMiniIcon iconKey={p.artworkKey} size={28} />
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 line-clamp-1">{p.name}</p>
                          <p className="text-[11px] text-slate-400">Đã bán: {p.soldCount}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{cat?.name || '—'}</td>
                    <td className="px-4 py-3 font-extrabold text-slate-900">
                      {formatVnd(p.price)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-[10.5px] font-bold ${
                          p.deliveryType === 'auto'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {p.deliveryType === 'auto' ? 'Tự động' : 'Thủ công'}
                      </span>
                      <span
                        className={`ml-2 font-bold ${
                          p.stockCount === 0 ? 'text-rose-600' : 'text-slate-700'
                        }`}
                      >
                        Kho: {p.stockCount}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void quickToggle(p, { isHot: !p.isHot })}
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ${
                            p.isHot
                              ? 'bg-orange-100 text-orange-700'
                              : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          <Flame className="h-3 w-3" /> Hot
                        </button>
                        <button
                          type="button"
                          onClick={() => void quickToggle(p, { active: !p.active })}
                          className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                            p.active
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {p.active ? 'Đang bán' : 'Đang ẩn'}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteProduct(p)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={saveProduct}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">
                {editing ? `Chỉnh sửa: ${editing.name}` : 'Thêm sản phẩm mới'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Tên sản phẩm *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Danh mục *</label>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Biểu tượng / Ảnh bìa</label>
                <select
                  value={form.artworkKey}
                  onChange={(e) =>
                    setForm({ ...form, artworkKey: e.target.value as ProductArtworkKey })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                >
                  {ARTWORK_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Giá bán (VNĐ) *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Giá gốc gạch ngang (tùy chọn)</label>
                <input
                  type="number"
                  min={0}
                  value={form.originalPrice}
                  onChange={(e) => setForm({ ...form, originalPrice: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Kiểu giao hàng</label>
                <select
                  value={form.deliveryType}
                  onChange={(e) =>
                    setForm({ ...form, deliveryType: e.target.value as DeliveryType })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="auto">Giao tự động (lấy từ kho key)</option>
                  <option value="manual">Xử lý thủ công</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tồn kho hiển thị</label>
                <input
                  type="number"
                  min={0}
                  value={form.stockCount}
                  onChange={(e) => setForm({ ...form, stockCount: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Thời hạn gói</label>
                <input
                  type="text"
                  value={form.durationLabel}
                  onChange={(e) => setForm({ ...form, durationLabel: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">URL ảnh tùy chỉnh (nếu có)</label>
                <input
                  type="url"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Chính sách bảo hành</label>
                <input
                  type="text"
                  value={form.warranty}
                  onChange={(e) => setForm({ ...form, warranty: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Mô tả chi tiết</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="sm:col-span-2 flex items-center gap-5 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.isHot}
                    onChange={(e) => setForm({ ...form, isHot: e.target.checked })}
                  />
                  Hiển thị trong mục Sản phẩm hot
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  />
                  Đang mở bán
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#1F2D3D] px-5 py-2 text-xs font-bold text-white hover:bg-[#111827] disabled:opacity-60"
              >
                {saving ? 'Đang lưu...' : 'Lưu & Đồng bộ cửa hàng'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function AdminInventoryTab({
  products,
  inventory,
  onMutated,
  onNotify,
}: {
  products: Product[];
  inventory: DigitalInventoryItem[];
  onMutated: (version?: number) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id || '');
  const [bulkLines, setBulkLines] = useState('');
  const [note, setNote] = useState('');
  const [filterProductId, setFilterProductId] = useState('all');
  const [submitting, setSubmitting] = useState(false);

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId || !bulkLines.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: selectedProductId, lines: bulkLines, note }),
      });
      const json = (await res.json()) as {
        addedCount?: number;
        version?: number;
        error?: string;
      };
      if (!res.ok) {
        onNotify(json.error || 'Không thể nhập kho.', 'error');
        return;
      }
      setBulkLines('');
      setNote('');
      onMutated(json.version);
      onNotify(`Đã nhập ${json.addedCount} key/tài khoản vào kho tự động!`);
    } finally {
      setSubmitting(false);
    }
  };

  const deleteItem = async (id: string) => {
    const res = await fetch(`/api/admin/inventory/${id}`, { method: 'DELETE' });
    const json = (await res.json()) as { version?: number; error?: string };
    if (!res.ok) {
      onNotify(json.error || 'Không thể xóa.', 'error');
      return;
    }
    onMutated(json.version);
    onNotify('Đã xóa 1 mục khỏi kho key.');
  };

  const visibleItems = inventory.filter(
    (item) => filterProductId === 'all' || item.productId === filterProductId
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-5">
      <form
        onSubmit={handleImport}
        className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 h-fit"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-emerald-600" />
          <h3 className="text-sm font-extrabold text-slate-900">Nhập kho tự động</h3>
        </div>
        <p className="text-xs text-slate-500">
          Mỗi dòng là 1 tài khoản hoặc API Key. Số lượng tồn kho ngoài trang bán sẽ tự động đồng bộ!
        </p>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Chọn sản phẩm</label>
          <select
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (Kho: {p.stockCount})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Danh sách tài khoản / Key (1 mục / dòng)
          </label>
          <textarea
            rows={6}
            required
            value={bulkLines}
            onChange={(e) => setBulkLines(e.target.value)}
            placeholder={'acc01@shopminh247.vn | Pass123\nacc02@shopminh247.vn | Pass456'}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Ghi chú lô hàng</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="VD: Lô nhập ngày hôm nay"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-[#1F2D3D] py-2.5 text-xs font-bold text-white hover:bg-[#111827] disabled:opacity-60"
        >
          {submitting ? 'Đang nhập kho...' : 'Nhập kho & Đồng bộ tồn kho'}
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
          <h3 className="text-sm font-extrabold text-slate-900">
            Kho key hiện có ({visibleItems.length})
          </h3>
          <select
            value={filterProductId}
            onChange={(e) => setFilterProductId(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
          >
            <option value="all">Tất cả sản phẩm</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto max-h-[540px]">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 sticky top-0">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Sản phẩm</th>
                <th className="px-4 py-2.5 font-semibold">Nội dung Key / TK</th>
                <th className="px-4 py-2.5 font-semibold">Trạng thái</th>
                <th className="px-4 py-2.5 font-semibold text-right">Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleItems.map((item) => {
                const prod = products.find((p) => p.id === item.productId);
                return (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-semibold text-slate-800 max-w-[180px] truncate">
                      {prod?.name || item.productId}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-700 break-all">
                      {item.payload}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                          item.status === 'available'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {item.status === 'available' ? 'Sẵn sàng' : 'Đã giao'}
                      </span>
                      {item.soldAt && (
                        <span className="block text-[10px] text-slate-400">
                          {formatDateTime(item.soldAt)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => void deleteItem(item.id)}
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                        aria-label="Xóa key"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminCategoriesTab({
  categories,
  products,
  onMutated,
  onNotify,
}: {
  categories: Category[];
  products: Product[];
  onMutated: (version?: number) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [name, setName] = useState('');
  const [iconKey, setIconKey] = useState<ProductArtworkKey>('chatgpt');
  const [description, setDescription] = useState('');

  const createCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, iconKey, description }),
    });
    const json = (await res.json()) as { version?: number; error?: string };
    if (!res.ok) {
      onNotify(json.error || 'Không thể tạo danh mục.', 'error');
      return;
    }
    setName('');
    setDescription('');
    onMutated(json.version);
    onNotify('Đã thêm danh mục mới & đồng bộ lên trang chủ!');
  };

  const toggleActive = async (c: Category) => {
    const res = await fetch(`/api/admin/categories/${c.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !c.active }),
    });
    const json = (await res.json()) as { version?: number };
    if (res.ok) {
      onMutated(json.version);
      onNotify(`Đã ${!c.active ? 'hiển thị' : 'ẩn'} danh mục "${c.name}"`);
    }
  };

  const removeCategory = async (c: Category) => {
    if (!window.confirm(`Xóa danh mục "${c.name}"?`)) return;
    const res = await fetch(`/api/admin/categories/${c.id}`, { method: 'DELETE' });
    const json = (await res.json()) as { version?: number };
    if (res.ok) {
      onMutated(json.version);
      onNotify(`Đã xóa danh mục "${c.name}"`);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-5">
      <form
        onSubmit={createCategory}
        className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 h-fit"
      >
        <h3 className="text-sm font-extrabold text-slate-900">Thêm danh mục mới</h3>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Tên danh mục *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="VD: Claude Pro, Midjourney..."
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Icon hiển thị</label>
          <select
            value={iconKey}
            onChange={(e) => setIconKey(e.target.value as ProductArtworkKey)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          >
            {ARTWORK_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Mô tả ngắn</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-xl bg-[#1F2D3D] py-2.5 text-xs font-bold text-white hover:bg-[#111827]"
        >
          Thêm danh mục
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Danh mục</th>
              <th className="px-4 py-3 font-semibold">Số SP</th>
              <th className="px-4 py-3 font-semibold">Trạng thái</th>
              <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {categories.map((cat) => {
              const count = products.filter((p) => p.categoryId === cat.id).length;
              return (
                <tr key={cat.id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <CategoryMiniIcon iconKey={cat.iconKey} size={26} />
                      <div>
                        <p className="font-bold text-slate-900">{cat.name}</p>
                        <p className="text-[11px] text-slate-400">/{cat.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-700">{count}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => void toggleActive(cat)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        cat.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {cat.active ? 'Đang hiện' : 'Đang ẩn'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void removeCategory(cat)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                      aria-label={`Xóa ${cat.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminVpsTab({
  vpsPlans,
  onMutated,
  onNotify,
}: {
  vpsPlans: VpsPlan[];
  onMutated: (version?: number) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [editing, setEditing] = useState<VpsPlan | null>(null);
  const [form, setForm] = useState({
    name: '',
    monthlyPrice: 68000,
    cpu: '2 vCPU',
    ram: '4 GB RAM',
    ssd: '40 GB SSD NVMe',
    osSummary: 'Windows / Linux',
    stockCount: 20,
    isPopular: false,
    active: true,
  });

  const resetForm = () => {
    setEditing(null);
    setForm({
      name: '',
      monthlyPrice: 68000,
      cpu: '2 vCPU',
      ram: '4 GB RAM',
      ssd: '40 GB SSD NVMe',
      osSummary: 'Windows / Linux',
      stockCount: 20,
      isPopular: false,
      active: true,
    });
  };

  const submitVps = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editing ? `/api/admin/vps/${editing.id}` : '/api/admin/vps';
    const method = editing ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const json = (await res.json()) as { version?: number; error?: string };
    if (!res.ok) {
      onNotify(json.error || 'Không thể lưu gói VPS.', 'error');
      return;
    }
    resetForm();
    onMutated(json.version);
    onNotify(editing ? 'Đã cập nhật gói VPS!' : 'Đã thêm gói VPS mới!');
  };

  const deleteVps = async (plan: VpsPlan) => {
    if (!window.confirm(`Xóa gói VPS "${plan.name}"?`)) return;
    const res = await fetch(`/api/admin/vps/${plan.id}`, { method: 'DELETE' });
    const json = (await res.json()) as { version?: number };
    if (res.ok) {
      onMutated(json.version);
      onNotify(`Đã xóa gói ${plan.name}`);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-5">
      <form
        onSubmit={submitVps}
        className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 h-fit"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
            <Server className="h-4 w-4 text-slate-700" />
            {editing ? `Sửa gói: ${editing.name}` : 'Thêm gói VPS Cloud'}
          </h3>
          {editing && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-slate-500 hover:text-slate-800"
            >
              Hủy sửa
            </button>
          )}
        </div>
        <input
          type="text"
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Tên gói (VD: Cloud Pro)"
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            required
            min={0}
            value={form.monthlyPrice}
            onChange={(e) => setForm({ ...form, monthlyPrice: Number(e.target.value) })}
            placeholder="Giá / tháng"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            type="number"
            min={0}
            value={form.stockCount}
            onChange={(e) => setForm({ ...form, stockCount: Number(e.target.value) })}
            placeholder="Tồn kho"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <input
            type="text"
            value={form.cpu}
            onChange={(e) => setForm({ ...form, cpu: e.target.value })}
            placeholder="CPU"
            className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
          />
          <input
            type="text"
            value={form.ram}
            onChange={(e) => setForm({ ...form, ram: e.target.value })}
            placeholder="RAM"
            className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
          />
          <input
            type="text"
            value={form.ssd}
            onChange={(e) => setForm({ ...form, ssd: e.target.value })}
            placeholder="SSD"
            className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
          />
        </div>
        <div className="flex items-center gap-4 text-xs">
          <label className="inline-flex items-center gap-1.5 font-semibold">
            <input
              type="checkbox"
              checked={form.isPopular}
              onChange={(e) => setForm({ ...form, isPopular: e.target.checked })}
            />
            Nhãn Phổ biến
          </label>
          <label className="inline-flex items-center gap-1.5 font-semibold">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
            />
            Hiển thị
          </label>
        </div>
        <button
          type="submit"
          className="w-full rounded-xl bg-[#1F2D3D] py-2.5 text-xs font-bold text-white hover:bg-[#111827]"
        >
          {editing ? 'Lưu thay đổi' : 'Thêm gói VPS'}
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
        {vpsPlans.map((plan) => (
          <div
            key={plan.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-slate-900">{plan.name}</h4>
                <div className="flex items-center gap-1">
                  {plan.isPopular && (
                    <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white">
                      Phổ biến
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      plan.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {plan.active ? 'Hiện' : 'Ẩn'}
                  </span>
                </div>
              </div>
              <p className="mt-1 text-lg font-extrabold text-slate-900">
                {formatVnd(plan.monthlyPrice)}
                <span className="text-xs font-normal text-slate-500"> / tháng</span>
              </p>
              <p className="mt-2 text-xs text-slate-600">
                {plan.cpu} • {plan.ram} • {plan.ssd} • Kho: {plan.stockCount}
              </p>
            </div>
            <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => {
                  setEditing(plan);
                  setForm({
                    name: plan.name,
                    monthlyPrice: plan.monthlyPrice,
                    cpu: plan.cpu,
                    ram: plan.ram,
                    ssd: plan.ssd,
                    osSummary: plan.osSummary,
                    stockCount: plan.stockCount,
                    isPopular: plan.isPopular,
                    active: plan.active,
                  });
                }}
                className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Chỉnh sửa
              </button>
              <button
                type="button"
                onClick={() => void deleteVps(plan)}
                className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                Xóa
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
