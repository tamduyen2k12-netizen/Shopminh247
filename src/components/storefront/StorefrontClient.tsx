'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUp,
  Bell,
  ChevronRight,
  LogIn,
  LogOut,
  Menu,
  MessageCircle,
  Package,
  Search,
  Send,
  ShoppingCart,
  User,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { CategoryMiniIcon, Shopminh247Logo } from '@/components/BrandArtwork';
import { AuthModal, WalletDepositModal } from '@/components/storefront/AuthAndWalletModals';
import { CartCheckoutDrawer } from '@/components/storefront/CartCheckoutDrawer';
import { HeroBannerCarousel } from '@/components/storefront/HeroBannerCarousel';
import { OrderHistoryModal } from '@/components/storefront/OrderHistoryModal';
import { ProductCard } from '@/components/storefront/ProductCard';
import { ProductDetailModal } from '@/components/storefront/ProductDetailModal';
import { VpsSection } from '@/components/storefront/VpsSection';
import { formatVnd } from '@/lib/format';
import { useLiveSync } from '@/lib/use-live-sync';
import type {
  CartItem,
  Order,
  Product,
  PublicStoreSnapshot,
  PublicUser,
  VpsPlan,
} from '@/lib/types';

interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'error';
}

export function StorefrontClient({
  initialStore,
  initialUser,
}: {
  initialStore: PublicStoreSnapshot;
  initialUser: PublicUser | null;
}) {
  const [user, setUser] = useState<PublicUser | null>(initialUser);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, message, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (!res.ok) return;
      const json = (await res.json()) as { user: PublicUser | null };
      setUser(json.user);
    } catch {
      // Ignore transient network errors
    }
  }, []);

  // Continuous live synchronization with Admin & backend store
  const { data: liveStore, connected } = useLiveSync<PublicStoreSnapshot>({
    endpoint: '/api/store',
    initialData: initialStore,
    pollIntervalMs: 3000,
    onSynced: () => {
      void refreshMe();
    },
  });

  const store = liveStore ?? initialStore;

  // Hydrate cart from localStorage cleanly
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('shopminh247_cart');
      if (saved) {
        const parsed = JSON.parse(saved) as CartItem[];
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('shopminh247_cart', JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart]);

  // Keep cart item prices synced with latest Admin edits
  useEffect(() => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.itemType === 'product') {
          const latest = store.products.find((p) => p.id === item.itemId);
          if (latest && (latest.price !== item.unitPrice || latest.name !== item.name)) {
            return { ...item, unitPrice: latest.price, name: latest.name };
          }
        }
        return item;
      })
    );
  }, [store.products]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of store.products) {
      map.set(p.categoryId, (map.get(p.categoryId) || 0) + 1);
    }
    return map;
  }, [store.products]);

  const hotProducts = useMemo(
    () => store.products.filter((p) => p.isHot),
    [store.products]
  );

  const filteredProducts = useMemo(() => {
    const q = activeSearch.trim().toLowerCase();
    if (!q && !selectedCategoryId) return null;
    return store.products.filter((p) => {
      if (selectedCategoryId && p.categoryId !== selectedCategoryId) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [store.products, activeSearch, selectedCategoryId]);

  const addProductToCart = (product: Product, qty = 1, openDrawer = false) => {
    if (product.stockCount <= 0) {
      notify('Sản phẩm hiện tạm hết hàng.', 'error');
      return;
    }
    const key = `product:${product.id}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key
            ? { ...i, quantity: Math.min(product.stockCount, i.quantity + qty) }
            : i
        );
      }
      return [
        ...prev,
        {
          key,
          itemType: 'product',
          itemId: product.id,
          name: product.name,
          unitPrice: product.price,
          quantity: Math.min(product.stockCount, qty),
          artworkKey: product.artworkKey,
          imageUrl: product.imageUrl,
          deliveryType: product.deliveryType,
        },
      ];
    });
    if (openDrawer) {
      setCartOpen(true);
    } else {
      notify(`Đã thêm "${product.name}" vào giỏ hàng`);
    }
  };

  const handleOrderVps = (plan: VpsPlan, os: string, months: number, unitPrice: number) => {
    const key = `vps:${plan.id}:${os}:${months}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        {
          key,
          itemType: 'vps',
          itemId: plan.id,
          name: `VPS ${plan.name} (${months} tháng)`,
          unitPrice,
          quantity: 1,
          deliveryType: 'manual',
          vpsOs: os,
          vpsMonths: months,
        },
      ];
    });
    setCartOpen(true);
  };

  const handleUpdateQty = (key: string, nextQty: number) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    setCart((prev) => prev.map((i) => (i.key === key ? { ...i, quantity: nextQty } : i)));
  };

  const handleOrderSuccess = (_order: Order, newBalance?: number) => {
    if (typeof newBalance === 'number') {
      setUser((prev) => (prev ? { ...prev, balance: newBalance } : prev));
    }
    void refreshMe();
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setUserMenuOpen(false);
    notify('Đã đăng xuất khỏi tài khoản.');
  };

  const totalCartItems = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F4F6F9] text-slate-900">
      {/* Live Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-[60] max-w-sm rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-xl transition-all ${
            toast.type === 'error' ? 'bg-rose-600' : 'bg-[#1E293B]'
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* Announcement Banner synced from Admin */}
      {store.settings.announcementActive && store.settings.announcementText && showAnnouncement && (
        <div className="bg-[#16202C] text-slate-100 text-xs">
          <div className="mx-auto flex max-w-[1220px] items-center justify-between gap-3 px-4 py-2 sm:px-6">
            <p className="flex items-center gap-2 truncate">
              <Bell className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span className="truncate">{store.settings.announcementText}</span>
            </p>
            <button
              type="button"
              aria-label="Ẩn thông báo"
              onClick={() => setShowAnnouncement(false)}
              className="rounded p-0.5 text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Maintenance Warning Banner */}
      {store.settings.maintenanceMode && (
        <div className="bg-amber-500 text-slate-950 text-xs font-semibold">
          <div className="mx-auto flex max-w-[1220px] items-center justify-center gap-2 px-4 py-2">
            <Wrench className="h-3.5 w-3.5" />
            <span>
              Hệ thống đang tạm bảo trì nâng cấp — Bạn vẫn có thể xem sản phẩm &amp; liên hệ hỗ trợ.
            </span>
          </div>
        </div>
      )}

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/85 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1220px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left: Brand + Main Navigation */}
          <div className="flex items-center gap-6">
            <Link
              href="/"
              onClick={() => {
                setSelectedCategoryId(null);
                setActiveSearch('');
                setSearchInput('');
              }}
              className="flex items-center gap-2.5 focus:outline-none"
            >
              <Shopminh247Logo size={30} />
              <span className="text-[17px] font-extrabold tracking-tight text-slate-900">
                {store.settings.brandName}
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-1" aria-label="Điều hướng chính">
              <a
                href="#top"
                onClick={() => {
                  setSelectedCategoryId(null);
                  setActiveSearch('');
                  setSearchInput('');
                }}
                className={`rounded-lg px-3 py-1.5 text-[13px] font-semibold transition ${
                  !selectedCategoryId && !activeSearch
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                Trang chủ
              </a>
              <a
                href="#san-pham-hot"
                className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition"
              >
                Sản phẩm
              </a>
              <a
                href="#vps-cloud"
                className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition"
              >
                VPS
              </a>
              <button
                type="button"
                onClick={() => setOrdersOpen(true)}
                className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition"
              >
                Lịch sử đơn hàng
              </button>
            </nav>
          </div>

          {/* Right Utilities */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {/* Live Sync Pill */}
            <span
              title={`Đồng bộ thời gian thực — Phiên bản dữ liệu v${store.version}`}
              className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'
                }`}
              />
              Live v{store.version}
            </span>

            <button
              type="button"
              onClick={() => setOrdersOpen(true)}
              aria-label="Lịch sử đơn hàng"
              title="Lịch sử đơn hàng"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
            >
              <Package className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Giỏ hàng (${totalCartItems} sản phẩm)`}
              title="Giỏ hàng"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
            >
              <ShoppingCart className="h-[18px] w-[18px]" />
              <span className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                {totalCartItems}
              </span>
            </button>

            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-900 hover:border-slate-300 hover:bg-slate-100 transition"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1F2D3D] text-[11px] font-bold text-white">
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="hidden sm:inline max-w-[110px] truncate">{user.name}</span>
                  <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                    {formatVnd(user.balance)}
                  </span>
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                    <div className="border-b border-slate-100 px-3 py-2">
                      <p className="text-xs font-bold text-slate-900 truncate">{user.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          setWalletOpen(true);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Wallet className="h-3.5 w-3.5 text-emerald-600" /> Nạp tiền vào ví
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          setOrdersOpen(true);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Package className="h-3.5 w-3.5 text-slate-600" /> Đơn hàng của tôi
                      </button>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <LogOut className="h-3.5 w-3.5" /> Đăng xuất
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F2D3D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#111827] transition"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Đăng nhập</span>
              </button>
            )}

            <button
              type="button"
              aria-label="Mở menu di động"
              onClick={() => setMobileNavOpen((v) => !v)}
              className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Dropdown */}
        {mobileNavOpen && (
          <div className="border-t border-slate-100 bg-white px-4 py-3 md:hidden space-y-1">
            <a
              href="#top"
              onClick={() => setMobileNavOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-semibold text-slate-900 bg-slate-50"
            >
              Trang chủ
            </a>
            <a
              href="#san-pham-hot"
              onClick={() => setMobileNavOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700"
            >
              Sản phẩm
            </a>
            <a
              href="#vps-cloud"
              onClick={() => setMobileNavOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700"
            >
              VPS Cloud
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                setOrdersOpen(true);
              }}
              className="block w-full text-left rounded-lg px-3 py-2 text-sm font-medium text-slate-700"
            >
              Lịch sử đơn hàng
            </button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1220px] flex-1 px-4 py-6 sm:px-6 space-y-9">
        {/* Hero 2-Column Section (Matching Reference Screenshot) */}
        <section className="grid grid-cols-1 lg:grid-cols-[1fr_1.48fr] gap-5 items-stretch">
          {/* Left Hero Search Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/85 bg-white p-6 sm:p-7 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold tracking-wide text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {store.settings.heroBadge}
              </span>

              <h1 className="mt-4 text-[26px] sm:text-[31px] font-extrabold leading-[1.2] tracking-tight text-slate-900">
                {store.settings.heroTitle}
              </h1>

              <p className="mt-3 text-[13.5px] leading-relaxed text-slate-500">
                {store.settings.heroSubtitle}
              </p>

              {/* Search Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setActiveSearch(searchInput);
                }}
                className="mt-5 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-1.5 focus-within:border-slate-400 focus-within:bg-white transition"
              >
                <Search className="ml-2 h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="search"
                  aria-label="Tìm kiếm sản phẩm"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    if (!e.target.value) setActiveSearch('');
                  }}
                  placeholder="Tìm ChatGPT, Cursor, VPS..."
                  className="w-full bg-transparent px-1 py-1.5 text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-lg bg-[#1F2D3D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#111827] transition"
                >
                  Tìm sản phẩm
                </button>
              </form>
            </div>

            {/* Quick Category Pills */}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {store.categories.map((cat) => {
                const isSelected = selectedCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      setSelectedCategoryId((prev) => (prev === cat.id ? null : cat.id))
                    }
                    className={`rounded-lg border px-2.5 py-1 text-[11.5px] font-medium transition ${
                      isSelected
                        ? 'border-[#1F2D3D] bg-[#1F2D3D] text-white'
                        : 'border-slate-200 bg-slate-50/80 text-slate-600 hover:border-slate-300 hover:bg-white hover:text-slate-900'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Promo Banner + 2x2 Features */}
          <HeroBannerCarousel banners={store.banners} />
        </section>

        {/* Categories Strip */}
        <section aria-labelledby="categories-heading">
          <div className="mb-3.5 flex items-center justify-between">
            <h2 id="categories-heading" className="text-lg font-extrabold tracking-tight text-slate-900">
              Danh mục
            </h2>
            {selectedCategoryId && (
              <button
                type="button"
                onClick={() => setSelectedCategoryId(null)}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                Xem tất cả
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {store.categories.map((cat) => {
              const count = categoryCounts.get(cat.id) || 0;
              const active = selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    setSelectedCategoryId((prev) => (prev === cat.id ? null : cat.id))
                  }
                  className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition ${
                    active
                      ? 'border-[#1F2D3D] bg-white ring-1 ring-[#1F2D3D] shadow-sm'
                      : 'border-slate-200/85 bg-white hover:border-slate-300 hover:shadow-xs'
                  }`}
                >
                  <CategoryMiniIcon iconKey={cat.iconKey} size={30} />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">{cat.name}</p>
                    <p className="text-[11px] text-slate-500">{count} sản phẩm</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Filtered Results View when Searching / Filtering */}
        {filteredProducts !== null ? (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-slate-900">
                Kết quả lọc ({filteredProducts.length} sản phẩm)
              </h2>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryId(null);
                  setActiveSearch('');
                  setSearchInput('');
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Xóa bộ lọc
              </button>
            </div>
            {filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center">
                <p className="text-sm font-bold text-slate-800">
                  Không tìm thấy sản phẩm phù hợp
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Thử tìm từ khóa khác như ChatGPT, Gemini, Cursor, Codex hoặc CapCut.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onSelect={setDetailProduct}
                    onAddToCart={(p) => addProductToCart(p, 1, false)}
                    onBuyNow={(p) => addProductToCart(p, 1, true)}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          <>
            {/* Sản phẩm hot */}
            {hotProducts.length > 0 && (
              <section id="san-pham-hot" className="scroll-mt-20">
                <div className="mb-3.5 flex items-center justify-between">
                  <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                    Sản phẩm hot
                  </h2>
                  <span className="text-xs font-medium text-slate-500">
                    {hotProducts.length} sản phẩm nổi bật
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                  {hotProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onSelect={setDetailProduct}
                      onAddToCart={(p) => addProductToCart(p, 1, false)}
                      onBuyNow={(p) => addProductToCart(p, 1, true)}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Dynamic Category Sections (Synced with Admin Categories & Products) */}
            {store.categories.map((cat) => {
              const catProducts = store.products.filter((p) => p.categoryId === cat.id);
              if (catProducts.length === 0) return null;
              return (
                <section
                  key={cat.id}
                  id={`cat-${cat.slug}`}
                  className="scroll-mt-20"
                >
                  <div className="mb-3.5 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <CategoryMiniIcon iconKey={cat.iconKey} size={24} />
                      <h2 className="text-[17px] font-extrabold tracking-tight text-slate-900">
                        {cat.name}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className="inline-flex items-center gap-0.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
                    >
                      Xem thêm <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    {catProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        onSelect={setDetailProduct}
                        onAddToCart={(p) => addProductToCart(p, 1, false)}
                        onBuyNow={(p) => addProductToCart(p, 1, true)}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </>
        )}

        {/* VPS Cloud Section */}
        <VpsSection plans={store.vpsPlans} onOrderVps={handleOrderVps} />
      </main>

      {/* Dark Navy Footer matching Reference Screenshot */}
      <footer className="mt-12 bg-[#16202C] text-slate-300">
        <div className="mx-auto max-w-[1220px] px-4 py-10 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <Shopminh247Logo dark size={30} />
                <span className="text-lg font-extrabold tracking-tight text-white">
                  {store.settings.brandName}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-400 max-w-sm">
                {store.settings.tagline}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">Cửa hàng</h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-400">
                <li>
                  <a href="#san-pham-hot" className="hover:text-white transition">
                    Sản phẩm nổi bật
                  </a>
                </li>
                <li>
                  <a href="#vps-cloud" className="hover:text-white transition">
                    VPS Cloud NVMe
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setOrdersOpen(true)}
                    className="hover:text-white transition"
                  >
                    Tra cứu &amp; Lịch sử đơn hàng
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">Hỗ trợ</h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-400">
                <li>
                  <a
                    href={store.settings.zaloUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 hover:text-white transition"
                  >
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-sky-500 text-[10px] font-bold text-white">
                      Z
                    </span>
                    Zalo hỗ trợ 24/7
                  </a>
                </li>
                <li>
                  <a
                    href={store.settings.telegramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 hover:text-white transition"
                  >
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-blue-500 text-white">
                      <Send className="h-3 w-3" />
                    </span>
                    Telegram / Facebook
                  </a>
                </li>
                <li>Email: {store.settings.supportEmail}</li>
                <li>Giờ làm việc: {store.settings.workingHours}</li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5 text-xs text-slate-400">
            <p>© 2026 {store.settings.brandName}. All rights reserved.</p>
            <div className="flex items-center gap-2">
              <a
                href={store.settings.zaloUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
              >
                <MessageCircle className="h-3.5 w-3.5" /> Liên hệ Zalo
              </a>
              <a
                href="#top"
                aria-label="Lên đầu trang"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-900 shadow hover:bg-slate-100 transition"
              >
                <ArrowUp className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <ProductDetailModal
        product={detailProduct}
        category={store.categories.find((c) => c.id === detailProduct?.categoryId)}
        onClose={() => setDetailProduct(null)}
        onAddToCart={(p, q) => addProductToCart(p, q, false)}
        onBuyNow={(p, q) => addProductToCart(p, q, true)}
      />

      <CartCheckoutDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={(k) => setCart((prev) => prev.filter((i) => i.key !== k))}
        onClearCart={() => setCart([])}
        user={user}
        settings={store.settings}
        storeVersion={store.version}
        onOrderSuccess={handleOrderSuccess}
        onOpenAuth={() => setAuthOpen(true)}
        onNotify={notify}
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={(u) => {
          setUser(u);
          notify(`Chào mừng ${u.name} quay trở lại ${store.settings.brandName}!`);
        }}
      />

      <WalletDepositModal
        open={walletOpen}
        onClose={() => setWalletOpen(false)}
        user={user}
        settings={store.settings}
        onNotify={notify}
      />

      <OrderHistoryModal
        open={ordersOpen}
        onClose={() => setOrdersOpen(false)}
        user={user}
        storeVersion={store.version}
        onNotify={notify}
      />

      {/* Quick User Floating Action for Logged Out */}
      {!user && (
        <button
          type="button"
          onClick={() => setAuthOpen(true)}
          className="sr-only"
        >
          <User className="h-4 w-4" /> Đăng nhập tài khoản
        </button>
      )}
    </div>
  );
}
