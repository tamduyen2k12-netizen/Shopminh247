'use client';

import { ShoppingCart } from 'lucide-react';
import { ProductArtwork } from '@/components/BrandArtwork';
import { formatVnd } from '@/lib/format';
import type { Product } from '@/lib/types';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export function ProductCard({
  product,
  onSelect,
  onBuyNow,
  onAddToCart,
}: ProductCardProps) {
  const outOfStock = product.stockCount <= 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all hover:border-slate-300 hover:shadow-md">
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="relative block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
      >
        <ProductArtwork
          artworkKey={product.artworkKey}
          imageUrl={product.imageUrl}
          alt={product.name}
          outOfStock={outOfStock}
        />
        {product.originalPrice && product.originalPrice > product.price && !outOfStock && (
          <span className="absolute top-2.5 right-2.5 rounded-full bg-rose-500 px-2 py-0.5 text-[10.5px] font-bold text-white shadow-sm">
            -{Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}%
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col justify-between p-3.5">
        <div>
          <button
            type="button"
            onClick={() => onSelect(product)}
            className="text-left focus:outline-none"
          >
            <h3 className="line-clamp-2 min-h-[2.5rem] text-[13.5px] font-semibold leading-snug text-slate-900 group-hover:text-slate-700">
              {product.name}
            </h3>
          </button>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {outOfStock ? (
              <span className="inline-flex items-center rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-600">
                Hết hàng
              </span>
            ) : product.deliveryType === 'auto' ? (
              <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                Giao tự động
              </span>
            ) : (
              <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                Xử lý thủ công
              </span>
            )}
            {!outOfStock && (
              <span className="text-[11px] text-slate-400">Kho: {product.stockCount}</span>
            )}
          </div>
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="min-w-0">
            <p className="text-[15px] font-extrabold tracking-tight text-slate-900">
              {formatVnd(product.price)}
            </p>
            {product.originalPrice && product.originalPrice > product.price && (
              <p className="text-[11px] text-slate-400 line-through">
                {formatVnd(product.originalPrice)}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {!outOfStock && (
              <button
                type="button"
                aria-label={`Thêm ${product.name} vào giỏ`}
                onClick={() => onAddToCart(product)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 transition"
                title="Thêm vào giỏ hàng"
              >
                <ShoppingCart className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onBuyNow(product)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                outOfStock
                  ? 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400'
                  : 'bg-[#1F2D3D] text-white hover:bg-[#111827] active:scale-[0.98]'
              }`}
            >
              {outOfStock ? 'Hết hàng' : 'Mua ngay'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
