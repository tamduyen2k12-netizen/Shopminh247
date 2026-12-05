'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, Copy, Package, RefreshCw, Search, X, XCircle } from 'lucide-react';
import { formatDateTime, formatVnd } from '@/lib/format';
import { broadcastStoreMutation } from '@/lib/use-live-sync';
import type { Order, OrderStatus, PublicUser } from '@/lib/types';

const STATUS_META: Record<OrderStatus, { label: string; badgeClass: string }> = {
  pending_payment: {
    label: 'Chờ thanh toán',
    badgeClass: 'bg-slate-100 text-slate-700',
  },
  processing: {
    label: 'Đang xử lý',
    badgeClass: 'bg-amber-50 text-amber-700',
  },
  completed: {
    label: 'Hoàn thành',
    badgeClass: 'bg-emerald-50 text-emerald-700',
  },
  cancelled: {
    label: 'Đã hủy',
    badgeClass: 'bg-rose-50 text-rose-700',
  },
  refunded: {
    label: 'Đã hoàn tiền',
    badgeClass: 'bg-purple-50 text-purple-700',
  },
};

export function OrderHistoryModal({
  open,
  onClose,
  user,
  storeVersion,
  onNotify,
}: {
  open: boolean;
  onClose: () => void;
  user: PublicUser | null;
  storeVersion: number;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [lookupCode, setLookupCode] = useState('');
  const [lookupContact, setLookupContact] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (lookupCode.trim()) qs.set('code', lookupCode.trim());
      if (lookupContact.trim()) qs.set('contact', lookupContact.trim());
      const res = await fetch(`/api/orders${qs.toString() ? `?${qs.toString()}` : ''}`, {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const json = (await res.json()) as { orders?: Order[] };
      setOrders(json.orders || []);
    } finally {
      setLoading(false);
    }
  }, [lookupCode, lookupContact]);

  useEffect(() => {
    if (open) {
      void loadOrders();
    }
  }, [open, storeVersion, user, loadOrders]);

  if (!open) return null;

  const confirmOrder = async (order: Order) => {
    const res = await fetch(`/api/orders/${order.id}/confirm-payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderCode: order.orderCode }),
    });
    const json = (await res.json()) as { message?: string; version?: number; error?: string };
    if (!res.ok) {
      onNotify(json.error || 'Chưa thể xác nhận.', 'error');
      return;
    }
    broadcastStoreMutation(json.version);
    onNotify(json.message || 'Đơn hàng của bạn sẽ gửi cho bạn ngay khi tiền vào');
    void loadOrders();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Lịch sử đơn hàng Shopminh247"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-slate-900" />
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Lịch sử & Tra cứu đơn hàng
              </h2>
              <p className="text-[11px] text-slate-500">
                Tự động đồng bộ trạng thái &amp; thông tin đơn hàng theo thời gian thực
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void loadOrders()}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Làm mới danh sách"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              aria-label="Đóng"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Lookup bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadOrders();
          }}
          className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 border-b border-slate-100 bg-slate-50/80 px-6 py-3"
        >
          <input
            type="text"
            value={lookupCode}
            onChange={(e) => setLookupCode(e.target.value.toUpperCase())}
            placeholder="Mã đơn (VD: SM247-810241)..."
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
          />
          <input
            type="text"
            value={lookupContact}
            onChange={(e) => setLookupContact(e.target.value)}
            placeholder="Email hoặc SĐT đặt hàng..."
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1F2D3D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#111827]"
          >
            <Search className="h-3.5 w-3.5" /> Tra cứu
          </button>
        </form>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {orders.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-bold text-slate-800">
                {user ? 'Bạn chưa có đơn hàng nào' : 'Nhập mã đơn + Email/SĐT hoặc đăng nhập để xem đơn'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Mọi đơn hàng và tài khoản đã giao đều được lưu an toàn tại đây.
              </p>
            </div>
          ) : (
            orders.map((order) => {
              const meta = STATUS_META[order.status];
              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-slate-200 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-extrabold text-slate-900">
                          {order.orderCode}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                        >
                          {order.status === 'completed' ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : order.status === 'cancelled' || order.status === 'refunded' ? (
                            <XCircle className="h-3 w-3" />
                          ) : (
                            <Clock className="h-3 w-3" />
                          )}
                          {meta.label}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {formatDateTime(order.createdAt)} •{' '}
                        {order.paymentMethod === 'wallet' ? 'Ví Shopminh247' : 'Chuyển khoản VietQR'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-extrabold text-slate-900">
                        {formatVnd(order.total)}
                      </p>
                      {order.status === 'pending_payment' && (
                        <button
                          type="button"
                          onClick={() => void confirmOrder(order)}
                          className="mt-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                        >
                          Xác nhận đã CK
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="rounded-xl bg-slate-50 p-3 space-y-1.5">
                        <div className="flex justify-between text-xs font-semibold text-slate-900">
                          <span>
                            {item.name} × {item.quantity}
                            {item.vpsOs ? ` (${item.vpsOs})` : ''}
                          </span>
                          <span>{formatVnd(item.unitPrice * item.quantity)}</span>
                        </div>
                        {item.deliveredCredentials.length > 0 && (
                          <div className="space-y-1 pt-1">
                            {item.deliveredCredentials.map((cred, cIdx) => (
                              <div
                                key={cIdx}
                                className="flex items-center justify-between gap-2 rounded-lg bg-slate-900 px-3 py-2 font-mono text-[11.5px] text-emerald-300"
                              >
                                <span className="break-all">{cred}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    void navigator.clipboard?.writeText(cred);
                                    onNotify('Đã sao chép thông tin tài khoản!');
                                  }}
                                  className="shrink-0 rounded bg-white/10 p-1 text-white hover:bg-white/20"
                                  aria-label="Sao chép"
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {order.status === 'processing' && (
                    <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
                      Đơn hàng của bạn sẽ gửi cho bạn ngay khi tiền vào.
                    </p>
                  )}

                  {order.adminNote && (
                    <p className="rounded-xl bg-sky-50 px-3 py-2 text-xs text-sky-900">
                      <strong>Ghi chú từ Shopminh247:</strong> {order.adminNote}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
