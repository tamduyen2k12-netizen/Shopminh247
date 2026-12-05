'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  CreditCard,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Tag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { buildVietQrUrl, formatVnd } from '@/lib/format';
import { broadcastStoreMutation } from '@/lib/use-live-sync';
import type { CartItem, Order, PublicUser, SiteSettings } from '@/lib/types';

interface CartCheckoutDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (key: string, qty: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  user: PublicUser | null;
  settings: SiteSettings;
  storeVersion: number;
  onOrderSuccess: (order: Order, newBalance?: number) => void;
  onOpenAuth: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function CartCheckoutDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  user,
  settings,
  storeVersion,
  onOrderSuccess,
  onOpenAuth,
  onNotify,
}: CartCheckoutDrawerProps) {
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerNote, setCustomerNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'vietqr' | 'wallet'>('vietqr');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
    description: string;
  } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [confirmingQr, setConfirmingQr] = useState(false);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name);
      setCustomerEmail((prev) => prev || user.email);
      setCustomerPhone((prev) => prev || user.phone);
    }
  }, [user]);

  // Live-sync the active created order when Admin confirms payment & delivers credentials
  useEffect(() => {
    if (!open || !createdOrder) return;
    let cancelled = false;
    const syncOrder = async () => {
      try {
        const qs = new URLSearchParams({
          code: createdOrder.orderCode,
          contact: createdOrder.customerEmail,
        });
        const res = await fetch(`/api/orders?${qs.toString()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const json = (await res.json()) as { orders?: Order[] };
        const fresh = json.orders?.find((o) => o.id === createdOrder.id);
        if (!cancelled && fresh && fresh.updatedAt !== createdOrder.updatedAt) {
          setCreatedOrder(fresh);
          if (fresh.status === 'completed' && createdOrder.status !== 'completed') {
            onNotify(`Đơn hàng ${fresh.orderCode} đã được xác nhận và gửi tài khoản!`);
          }
        }
      } catch {
        // Ignore transient sync failures
      }
    };
    void syncOrder();
    return () => {
      cancelled = true;
    };
  }, [open, storeVersion, createdOrder, onNotify]);

  if (!open) return null;

  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const discount = appliedCoupon ? Math.min(subtotal, appliedCoupon.discount) : 0;
  const total = Math.max(0, subtotal - discount);

  const handleApplyCoupon = async () => {
    setCouponError(null);
    if (!couponInput.trim()) return;
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponInput.trim(), subtotal }),
      });
      const json = (await res.json()) as {
        code?: string;
        discount?: number;
        description?: string;
        error?: string;
      };
      if (!res.ok || !json.code) {
        setAppliedCoupon(null);
        setCouponError(json.error || 'Mã giảm giá không hợp lệ.');
        return;
      }
      setAppliedCoupon({
        code: json.code,
        discount: json.discount || 0,
        description: json.description || '',
      });
      onNotify(`Đã áp dụng mã ${json.code} (-${formatVnd(json.discount || 0)})`);
    } catch {
      setCouponError('Không thể kiểm tra mã giảm giá.');
    }
  };

  const handlePlaceOrder = async () => {
    setCheckoutError(null);
    if (items.length === 0) return;
    if (paymentMethod === 'wallet' && !user) {
      onOpenAuth();
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          customerNote,
          paymentMethod,
          couponCode: appliedCoupon?.code,
          items: items.map((i) => ({
            itemType: i.itemType,
            itemId: i.itemId,
            quantity: i.quantity,
            vpsOs: i.vpsOs,
            vpsMonths: i.vpsMonths,
          })),
        }),
      });
      const json = (await res.json()) as {
        order?: Order;
        balance?: number;
        version?: number;
        error?: string;
      };
      if (!res.ok || !json.order) {
        setCheckoutError(json.error || 'Không thể đặt hàng.');
        return;
      }

      broadcastStoreMutation(json.version);
      setCreatedOrder(json.order);
      onClearCart();
      setAppliedCoupon(null);
      setCouponInput('');
      onOrderSuccess(json.order, json.balance);
      onNotify(
        json.order.status === 'processing'
          ? 'Đơn hàng của bạn sẽ gửi cho bạn ngay khi tiền vào'
          : `Đã tạo đơn hàng ${json.order.orderCode}! Vui lòng quét VietQR và ấn xác nhận.`
      );
    } catch {
      setCheckoutError('Lỗi kết nối máy chủ, vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmVietQr = async () => {
    if (!createdOrder) return;
    setConfirmingQr(true);
    try {
      const res = await fetch(`/api/orders/${createdOrder.id}/confirm-payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderCode: createdOrder.orderCode }),
      });
      const json = (await res.json()) as {
        order?: Order;
        message?: string;
        version?: number;
        error?: string;
      };
      if (!res.ok || !json.order) {
        onNotify(json.error || 'Chưa thể xác nhận thanh toán.', 'error');
        return;
      }
      broadcastStoreMutation(json.version);
      setCreatedOrder(json.order);
      onOrderSuccess(json.order);
      onNotify(json.message || 'Đơn hàng của bạn sẽ gửi cho bạn ngay khi tiền vào');
    } finally {
      setConfirmingQr(false);
    }
  };

  const copyText = (text: string) => {
    void navigator.clipboard?.writeText(text);
    onNotify('Đã sao chép vào bộ nhớ tạm!');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Giỏ hàng và thanh toán"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-slate-900" />
            <h2 className="text-base font-extrabold text-slate-900">
              {createdOrder ? `Đơn hàng ${createdOrder.orderCode}` : `Giỏ hàng (${items.length})`}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Đóng giỏ hàng"
            onClick={() => {
              setCreatedOrder(null);
              onClose();
            }}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {createdOrder ? (
            <div className="space-y-4">
              <div
                className={`rounded-2xl border p-4 ${
                  createdOrder.status === 'completed'
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : createdOrder.status === 'processing'
                      ? 'border-amber-200 bg-amber-50/80'
                      : 'border-sky-200 bg-sky-50/70'
                }`}
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2
                    className={`h-5 w-5 shrink-0 ${
                      createdOrder.status === 'completed'
                        ? 'text-emerald-600'
                        : createdOrder.status === 'processing'
                          ? 'text-amber-600'
                          : 'text-sky-600'
                    }`}
                  />
                  <p className="text-sm font-bold text-slate-900">
                    {createdOrder.status === 'completed'
                      ? 'Đơn hàng đã hoàn thành & giao tài khoản!'
                      : createdOrder.status === 'processing'
                        ? 'Đơn hàng của bạn sẽ gửi cho bạn ngay khi tiền vào'
                        : 'Quét mã VietQR bên dưới để thanh toán đơn hàng'}
                  </p>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Mã đơn: <strong className="text-slate-900">{createdOrder.orderCode}</strong> • Tổng
                  tiền: <strong className="text-slate-900">{formatVnd(createdOrder.total)}</strong>
                </p>
              </div>

              {createdOrder.status === 'pending_payment' && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center space-y-3">
                  <div className="mx-auto w-52 overflow-hidden rounded-xl border border-slate-200 bg-white p-2">
                    <img
                      src={buildVietQrUrl({
                        bankBin: settings.bankBin,
                        accountNo: settings.bankAccountNo,
                        accountName: settings.bankAccountName,
                        amount: createdOrder.total,
                        transferContent: createdOrder.orderCode,
                      })}
                      alt={`VietQR ${createdOrder.orderCode}`}
                      className="w-full h-auto rounded-lg"
                    />
                  </div>
                  <div className="space-y-1.5 text-left text-xs bg-white rounded-xl border border-slate-200 p-3">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Ngân hàng</span>
                      <span className="font-semibold text-slate-900">{settings.bankName}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Số tài khoản</span>
                      <button
                        type="button"
                        onClick={() => copyText(settings.bankAccountNo)}
                        className="inline-flex items-center gap-1 font-semibold text-slate-900 hover:text-sky-600"
                      >
                        {settings.bankAccountNo} <Copy className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Chủ tài khoản</span>
                      <span className="font-semibold text-slate-900">
                        {settings.bankAccountName}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Nội dung CK</span>
                      <button
                        type="button"
                        onClick={() => copyText(createdOrder.orderCode)}
                        className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 font-bold text-amber-900"
                      >
                        {createdOrder.orderCode} <Copy className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={confirmingQr}
                    onClick={handleConfirmVietQr}
                    className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60 transition"
                  >
                    {confirmingQr
                      ? 'Đang gửi xác nhận...'
                      : 'Tôi đã chuyển khoản — Xác nhận thanh toán'}
                  </button>
                </div>
              )}

              {/* Delivered Credentials Box */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Thông tin sản phẩm đã đặt
                </h3>
                {createdOrder.items.map((item, idx) => (
                  <div
                    key={`${createdOrder.id}-item-${idx}`}
                    className="rounded-xl border border-slate-200 p-3.5 space-y-2"
                  >
                    <div className="flex justify-between text-sm font-semibold text-slate-900">
                      <span>
                        {item.name} × {item.quantity}
                      </span>
                      <span>{formatVnd(item.unitPrice * item.quantity)}</span>
                    </div>
                    {item.vpsOs && (
                      <p className="text-xs text-slate-500">Hệ điều hành: {item.vpsOs}</p>
                    )}
                    {item.deliveredCredentials.length > 0 ? (
                      <div className="space-y-1.5 pt-1">
                        <p className="text-[11px] font-semibold text-emerald-700">
                          Tài khoản / Key đã giao:
                        </p>
                        {item.deliveredCredentials.map((cred, cIdx) => (
                          <div
                            key={cIdx}
                            className="flex items-center justify-between gap-2 rounded-lg bg-slate-900 px-3 py-2 font-mono text-xs text-emerald-300"
                          >
                            <span className="break-all">{cred}</span>
                            <button
                              type="button"
                              onClick={() => copyText(cred)}
                              className="shrink-0 rounded bg-white/10 p-1.5 text-white hover:bg-white/20"
                              aria-label="Sao chép tài khoản"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-amber-800 bg-amber-50 rounded-lg px-2.5 py-1.5 font-medium">
                        {createdOrder.status === 'pending_payment'
                          ? 'Vui lòng chuyển khoản đúng nội dung và ấn xác nhận. Đơn hàng của bạn sẽ gửi cho bạn ngay khi tiền vào.'
                          : 'Đơn hàng của bạn sẽ gửi cho bạn ngay khi tiền vào. Thông tin tài khoản sẽ tự động hiển thị tại đây và trong Lịch sử đơn hàng.'}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setCreatedOrder(null);
                  onClose();
                }}
                className="w-full rounded-xl bg-[#1F2D3D] py-2.5 text-xs font-semibold text-white hover:bg-[#111827]"
              >
                Tiếp tục mua sắm
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <p className="mt-3 text-sm font-bold text-slate-900">Giỏ hàng của bạn đang trống</p>
              <p className="mt-1 text-xs text-slate-500">
                Chọn tài khoản AI hoặc gói VPS Cloud để bắt đầu đặt mua.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Cart Items */}
              <div className="space-y-2.5">
                {items.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 line-clamp-2">{item.name}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {item.vpsOs ? `OS: ${item.vpsOs} • ` : ''}
                        {formatVnd(item.unitPrice)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Giảm số lượng"
                        onClick={() => onUpdateQty(item.key, item.quantity - 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label="Tăng số lượng"
                        onClick={() => onUpdateQty(item.key, item.quantity + 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        aria-label="Xóa sản phẩm"
                        onClick={() => onRemoveItem(item.key)}
                        className="ml-1 flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupon */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
                  <Tag className="h-3.5 w-3.5" /> Mã giảm giá (Thử: MINH247 hoặc SINHVIEN)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Nhập mã voucher..."
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold uppercase focus:border-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="rounded-lg bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-900"
                  >
                    Áp dụng
                  </button>
                </div>
                {couponError && <p className="mt-1.5 text-xs text-rose-600">{couponError}</p>}
                {appliedCoupon && (
                  <p className="mt-1.5 text-xs font-semibold text-emerald-700">
                    ✓ Đã áp dụng {appliedCoupon.code}: giảm {formatVnd(discount)}
                  </p>
                )}
              </div>

              {/* Customer Details */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Thông tin nhận hàng
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Họ và tên *"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
                  />
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Số điện thoại / Zalo *"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Email nhận tài khoản *"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
                />
                <input
                  type="text"
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  placeholder="Ghi chú cho Shopminh247 (VD: email nâng cấp chính chủ...)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
                />
              </div>

              {/* Payment Method */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Phương thức thanh toán
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('vietqr')}
                    className={`flex items-center gap-2 rounded-xl border p-3 text-left transition ${
                      paymentMethod === 'vietqr'
                        ? 'border-[#1F2D3D] bg-slate-50 ring-1 ring-[#1F2D3D]'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <QrCode className="h-4 w-4 text-slate-800 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-slate-900">VietQR 24/7</p>
                      <p className="text-[10.5px] text-slate-500">Chuyển khoản nhanh</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('wallet')}
                    className={`flex items-center gap-2 rounded-xl border p-3 text-left transition ${
                      paymentMethod === 'wallet'
                        ? 'border-[#1F2D3D] bg-slate-50 ring-1 ring-[#1F2D3D]'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <Wallet className="h-4 w-4 text-emerald-700 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-slate-900">Số dư ví</p>
                      <p className="text-[10.5px] text-slate-500">
                        {user ? formatVnd(user.balance) : 'Đăng nhập để dùng'}
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {checkoutError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {checkoutError}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Totals */}
        {!createdOrder && items.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50/70 p-5 space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Tạm tính</span>
                <span>{formatVnd(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Giảm giá ({appliedCoupon?.code})</span>
                  <span>−{formatVnd(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-1 border-t border-slate-200">
                <span>Tổng thanh toán</span>
                <span>{formatVnd(total)}</span>
              </div>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={handlePlaceOrder}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1F2D3D] py-3 text-xs font-bold text-white hover:bg-[#111827] disabled:opacity-60 transition"
            >
              <CreditCard className="h-4 w-4" />
              {submitting ? 'Đang xử lý đơn hàng...' : `Đặt mua ngay • ${formatVnd(total)}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
