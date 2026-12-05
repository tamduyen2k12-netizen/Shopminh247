'use client';

import { useState } from 'react';
import { CheckCircle2, Clock, ShieldCheck, ShoppingCart, X, Zap } from 'lucide-react';
import { ProductArtwork } from '@/components/BrandArtwork';
import { formatVnd } from '@/lib/format';
import type { Category, Product } from '@/lib/types';

interface ProductDetailModalProps {
  product: Product | null;
  category?: Category;
  onClose: () => void;
  onAddToCart: (product: Product, qty: number) => void;
  onBuyNow: (product: Product, qty: number) => void;
}

export function ProductDetailModal({
  product,
  category,
  onClose,
  onAddToCart,
  onBuyNow,
}: ProductDetailModalProps) {
  const [qty, setQty] = useState(1);

  if (!product) return null;
  const outOfStock = product.stockCount <= 0;
  const maxQty = Math.max(1, Math.min(20, product.stockCount));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="grid grid-cols-1 sm:grid-cols-[240px_1fr]">
          <div className="bg-slate-50 p-4 flex flex-col justify-between">
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <ProductArtwork
                artworkKey={product.artworkKey}
                imageUrl={product.imageUrl}
                alt={product.name}
                outOfStock={outOfStock}
              />
            </div>
            <div className="mt-3 space-y-1.5 text-xs text-slate-600">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>{product.warranty}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-slate-500 shrink-0" />
                <span>Thời hạn: {product.durationLabel}</span>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  {category && (
                    <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 mb-1.5">
                      {category.name}
                    </span>
                  )}
                  <h3
                    id="product-detail-title"
                    className="text-lg font-extrabold leading-snug text-slate-900"
                  >
                    {product.name}
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Đóng chi tiết sản phẩm"
                  onClick={onClose}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {outOfStock ? (
                  <span className="rounded-md bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-600">
                    Tạm hết hàng
                  </span>
                ) : product.deliveryType === 'auto' ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    <Zap className="h-3.5 w-3.5" /> Giao tự động 24/7
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                    <Clock className="h-3.5 w-3.5" /> Xử lý thủ công (5-15 phút)
                  </span>
                )}
                <span className="text-xs text-slate-500">
                  Đã bán: <strong className="text-slate-800">{product.soldCount}</strong>
                </span>
                <span className="text-xs text-slate-500">
                  • Còn lại: <strong className="text-slate-800">{product.stockCount}</strong>
                </span>
              </div>

              <div className="mt-4 flex items-baseline gap-2.5">
                <span className="text-2xl font-extrabold text-slate-900">
                  {formatVnd(product.price)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="text-sm text-slate-400 line-through">
                    {formatVnd(product.originalPrice)}
                  </span>
                )}
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {product.description}
              </p>

              <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 space-y-1">
                <p className="flex items-center gap-1.5 font-medium text-slate-800">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Cam kết từ Shopminh247
                </p>
                <p>
                  Tài khoản / key được kiểm tra kỹ trước khi giao. Hỗ trợ xử lý sự cố nhanh chóng
                  qua Zalo & Telegram trong suốt thời hạn gói.
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              {!outOfStock && (
                <div className="flex items-center rounded-xl border border-slate-200 bg-white">
                  <button
                    type="button"
                    aria-label="Giảm số lượng"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="px-3 py-1.5 text-sm font-bold text-slate-600 hover:text-slate-900"
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-sm font-bold text-slate-900">{qty}</span>
                  <button
                    type="button"
                    aria-label="Tăng số lượng"
                    onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                    className="px-3 py-1.5 text-sm font-bold text-slate-600 hover:text-slate-900"
                  >
                    +
                  </button>
                </div>
              )}

              <div className="flex flex-1 items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => {
                    onAddToCart(product, qty);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                >
                  <ShoppingCart className="h-4 w-4" /> Thêm giỏ hàng
                </button>
                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => {
                    onBuyNow(product, qty);
                    onClose();
                  }}
                  className="rounded-xl bg-[#1F2D3D] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#111827] disabled:opacity-50"
                >
                  {outOfStock ? 'Hết hàng' : `Mua ngay • ${formatVnd(product.price * qty)}`}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
