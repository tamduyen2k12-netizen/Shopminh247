'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  DollarSign,
  Edit3,
  Package,
  Search,
  ShoppingBag,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { formatDateTime, formatVnd } from '@/lib/format';
import type { AdminStoreSnapshot, Order, OrderStatus } from '@/lib/types';

const STATUS_LABELS: Record<OrderStatus, { label: string; cls: string }> = {
  pending_payment: { label: 'Chờ thanh toán', cls: 'bg-slate-100 text-slate-700' },
  processing: { label: 'Đang xử lý', cls: 'bg-amber-100 text-amber-800' },
  completed: { label: 'Hoàn thành', cls: 'bg-emerald-100 text-emerald-800' },
  cancelled: { label: 'Đã hủy', cls: 'bg-rose-100 text-rose-800' },
  refunded: { label: 'Hoàn tiền', cls: 'bg-purple-100 text-purple-800' },
};

export function AdminOverviewTab({
  state,
  onNavigateTab,
}: {
  state: AdminStoreSnapshot;
  onNavigateTab: (tab: string) => void;
}) {
  const stats = useMemo(() => {
    const completedOrders = state.orders.filter((o) => o.status === 'completed');
    const totalRevenue = completedOrders.reduce((s, o) => s + o.total, 0);
    const pendingOrders = state.orders.filter(
      (o) => o.status === 'processing' || o.status === 'pending_payment'
    ).length;
    const lowStockProducts = state.products.filter((p) => p.stockCount <= 2);
    const pendingDeposits = state.deposits.filter((d) => d.status === 'pending').length;
    const availableKeys = state.inventory.filter((i) => i.status === 'available').length;

    const categorySales = state.categories.map((cat) => {
      const catProdIds = new Set(
        state.products.filter((p) => p.categoryId === cat.id).map((p) => p.id)
      );
      const sold = state.products
        .filter((p) => catProdIds.has(p.id))
        .reduce((s, p) => s + p.soldCount, 0);
      return { id: cat.id, name: cat.name, sold };
    });
    const maxSold = Math.max(1, ...categorySales.map((c) => c.sold));

    return {
      totalRevenue,
      completedCount: completedOrders.length,
      pendingOrders,
      lowStockProducts,
      pendingDeposits,
      availableKeys,
      categorySales,
      maxSold,
    };
  }, [state]);

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Doanh thu hoàn thành</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <DollarSign className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {formatVnd(stats.totalRevenue)}
          </p>
          <p className="mt-1 text-xs text-emerald-700 font-medium">
            {stats.completedCount} đơn hoàn thành / {state.orders.length} tổng đơn
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className="rounded-2xl border border-slate-200 bg-white p-5 text-left hover:border-slate-300 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Đơn hàng cần xử lý</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <ShoppingBag className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.pendingOrders}</p>
          <p className="mt-1 text-xs text-slate-500">Nhấn để mở quản lý & giao hàng</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('inventory')}
          className="rounded-2xl border border-slate-200 bg-white p-5 text-left hover:border-slate-300 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Sản phẩm & Kho key</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <Package className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {state.products.length} SP • {stats.availableKeys} key
          </p>
          <p className="mt-1 text-xs text-rose-600 font-medium">
            {stats.lowStockProducts.length} sản phẩm sắp/đã hết hàng
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('users')}
          className="rounded-2xl border border-slate-200 bg-white p-5 text-left hover:border-slate-300 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Khách hàng & Nạp ví</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {state.users.length} thành viên
          </p>
          <p className="mt-1 text-xs text-amber-700 font-medium">
            {stats.pendingDeposits} lệnh nạp tiền đang chờ duyệt
          </p>
        </button>
      </div>

      {/* Charts + Alerts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Category Sales Bar Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-extrabold text-slate-900">Lượt bán theo danh mục</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Cập nhật trực tiếp theo mỗi đơn hàng khách đặt
          </p>
          <div className="mt-4 space-y-3">
            {stats.categorySales.map((cat) => (
              <div key={cat.id} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-700">{cat.name}</span>
                  <span className="font-bold text-slate-900">{cat.sold} đã bán</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#1F2D3D] transition-all duration-500"
                    style={{ width: `${Math.max(4, Math.round((cat.sold / stats.maxSold) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Low Stock + Recent Activity */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">Cảnh báo tồn kho thấp</h3>
              <button
                type="button"
                onClick={() => onNavigateTab('products')}
                className="text-xs font-semibold text-sky-700 hover:underline"
              >
                Quản lý sản phẩm
              </button>
            </div>
            {stats.lowStockProducts.length === 0 ? (
              <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                Tất cả sản phẩm đều còn tồn kho an toàn.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {stats.lowStockProducts.slice(0, 4).map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-amber-200/80 bg-amber-50/60 px-3 py-2 text-xs"
                  >
                    <span className="flex items-center gap-2 font-semibold text-slate-800 truncate">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span className="truncate">{p.name}</span>
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 font-bold ${
                        p.stockCount === 0
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      Còn {p.stockCount}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-sm font-extrabold text-slate-900">Nhật ký đồng bộ gần nhất</h3>
            <div className="mt-2.5 max-h-44 overflow-y-auto space-y-2">
              {state.logs.slice(0, 6).map((log) => (
                <div
                  key={log.id}
                  className="flex items-start justify-between gap-2 text-xs border-b border-slate-100 pb-2 last:border-0"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900">{log.actor}</span>{' '}
                    <span className="text-slate-600">{log.details}</span>
                  </div>
                  <span className="shrink-0 text-[10.5px] text-slate-400">
                    {formatDateTime(log.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-extrabold text-slate-900">Đơn hàng mới nhất</h3>
          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="text-xs font-semibold text-sky-700 hover:underline"
          >
            Xem tất cả ({state.orders.length})
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã đơn</th>
                <th className="px-4 py-3 font-semibold">Khách hàng</th>
                <th className="px-4 py-3 font-semibold">Sản phẩm</th>
                <th className="px-4 py-3 font-semibold">Tổng tiền</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.orders.slice(0, 6).map((order) => {
                const st = STATUS_LABELS[order.status];
                return (
                  <tr key={order.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">
                      {order.orderCode}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">{order.customerName}</p>
                      <p className="text-[11px] text-slate-500">{order.customerEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {order.items.map((i) => `${i.name} (×${i.quantity})`).join(', ')}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">{formatVnd(order.total)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${st.cls}`}>
                        {st.label}
                      </span>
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

export function AdminOrdersTab({
  orders,
  onMutated,
  onNotify,
}: {
  orders: Order[];
  onMutated: (version?: number) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [nextStatus, setNextStatus] = useState<OrderStatus>('processing');
  const [adminNote, setAdminNote] = useState('');
  const [credDrafts, setCredDrafts] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const quickApproveAndSend = async (order: Order) => {
    setApprovingId(order.id);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'completed' }),
      });
      const json = (await res.json()) as { version?: number; error?: string };
      if (!res.ok) {
        onNotify(json.error || 'Không thể duyệt đơn hàng.', 'error');
        return;
      }
      onMutated(json.version);
      onNotify(`Đã xác nhận nhận tiền & gửi đơn ${order.orderCode} tới khách hàng!`);
    } finally {
      setApprovingId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  const openEdit = (order: Order) => {
    setEditingOrder(order);
    setNextStatus(order.status);
    setAdminNote(order.adminNote || '');
    const draft: Record<number, string> = {};
    order.items.forEach((item, idx) => {
      draft[idx] = item.deliveredCredentials.join('\n');
    });
    setCredDrafts(draft);
  };

  const saveOrder = async () => {
    if (!editingOrder) return;
    setSaving(true);
    try {
      const deliveredByItemIndex: Record<number, string[]> = {};
      Object.entries(credDrafts).forEach(([k, val]) => {
        deliveredByItemIndex[Number(k)] = val
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean);
      });
      const res = await fetch(`/api/admin/orders/${editingOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: nextStatus,
          adminNote,
          deliveredByItemIndex,
        }),
      });
      const json = (await res.json()) as { version?: number; error?: string };
      if (!res.ok) {
        onNotify(json.error || 'Không thể cập nhật đơn hàng.', 'error');
        return;
      }
      onMutated(json.version);
      onNotify(`Đã cập nhật đơn ${editingOrder.orderCode} & đồng bộ tới khách hàng!`);
      setEditingOrder(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm mã đơn, tên khách, email, SĐT..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', 'pending_payment', 'processing', 'completed', 'cancelled', 'refunded'] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === st
                    ? 'bg-[#1F2D3D] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {st === 'all' ? 'Tất cả' : STATUS_LABELS[st].label}
              </button>
            )
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã đơn / Thời gian</th>
                <th className="px-4 py-3 font-semibold">Khách hàng</th>
                <th className="px-4 py-3 font-semibold">Chi tiết đơn</th>
                <th className="px-4 py-3 font-semibold">Thanh toán</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-right">Xử lý</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((order) => {
                const meta = STATUS_LABELS[order.status];
                return (
                  <tr key={order.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-mono font-extrabold text-slate-900">{order.orderCode}</p>
                      <p className="text-[11px] text-slate-400">{formatDateTime(order.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{order.customerName}</p>
                      <p className="text-[11px] text-slate-500">
                        {order.customerEmail} • {order.customerPhone}
                      </p>
                      {order.customerNote && (
                        <p className="mt-0.5 text-[11px] text-sky-700">Note: {order.customerNote}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 max-w-xs">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="mb-1">
                          <span className="font-semibold text-slate-800">
                            {item.name} ×{item.quantity}
                          </span>
                          {item.vpsOs && (
                            <span className="ml-1 text-[10.5px] text-slate-500">({item.vpsOs})</span>
                          )}
                          <span className="ml-1.5 text-[10.5px] text-emerald-700">
                            [{item.deliveredCredentials.length}/{item.quantity} đã giao]
                          </span>
                        </div>
                      ))}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-extrabold text-slate-900">{formatVnd(order.total)}</p>
                      <p className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Wallet className="h-3 w-3" />
                        {order.paymentMethod === 'wallet' ? 'Ví' : 'VietQR'}
                        {order.couponCode ? ` • ${order.couponCode}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.cls}`}
                      >
                        {order.status === 'completed' ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {meta.label}
                      </span>
                      {order.customerConfirmedPayment && order.status === 'processing' && (
                        <span className="mt-1 block text-[10.5px] font-bold text-emerald-700">
                          ✓ Khách báo đã CK — Kiểm tra tiền vào
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {(order.status === 'pending_payment' || order.status === 'processing') && (
                          <button
                            type="button"
                            disabled={approvingId === order.id}
                            onClick={() => void quickApproveAndSend(order)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {approvingId === order.id ? 'Đang gửi...' : 'Đã nhận tiền & Gửi đơn'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(order)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#1F2D3D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#111827]"
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Xử lý / Giao TK
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    Không có đơn hàng nào khớp bộ lọc.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Fulfillment Modal */}
      {editingOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingOrder(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Xử lý đơn hàng {editingOrder.orderCode}
                </h3>
                <p className="text-xs text-slate-500">
                  {editingOrder.customerName} • {editingOrder.customerEmail} •{' '}
                  {formatVnd(editingOrder.total)}
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setEditingOrder(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Trạng thái đơn hàng
              </label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold focus:border-slate-900 focus:outline-none"
              >
                <option value="pending_payment">Chờ thanh toán</option>
                <option value="processing">Đang xử lý</option>
                <option value="completed">Hoàn thành (Giao hàng xong)</option>
                <option value="cancelled">Đã hủy (Hoàn kho)</option>
                <option value="refunded">Hoàn tiền về ví khách (Hoàn kho)</option>
              </select>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-bold text-slate-700">
                Thông tin tài khoản / Key / IP VPS bàn giao (mỗi dòng 1 tài khoản):
              </p>
              {editingOrder.items.map((item, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                  <p className="text-xs font-bold text-slate-900">
                    {item.name} (SL: {item.quantity})
                    {item.vpsOs ? ` • OS: ${item.vpsOs}` : ''}
                  </p>
                  <textarea
                    rows={3}
                    value={credDrafts[idx] || ''}
                    onChange={(e) =>
                      setCredDrafts((prev) => ({ ...prev, [idx]: e.target.value }))
                    }
                    placeholder="VD: email@domain.com | Pass: 123456 hoặc IP: 103.x.x.x | root | pass"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs focus:border-slate-900 focus:outline-none"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Ghi chú gửi khách hàng
              </label>
              <input
                type="text"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="VD: Đã nâng cấp chính chủ xong, vui lòng đăng nhập lại app."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={saveOrder}
                className="rounded-xl bg-[#1F2D3D] px-5 py-2 text-xs font-bold text-white hover:bg-[#111827] disabled:opacity-60"
              >
                {saving ? 'Đang lưu...' : 'Lưu & Đồng bộ tới khách hàng'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
