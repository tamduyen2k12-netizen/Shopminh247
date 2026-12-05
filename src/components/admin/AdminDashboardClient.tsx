'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Database,
  ExternalLink,
  FolderKanban,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  Server,
  Settings,
  ShoppingBag,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { Shopminh247Logo } from '@/components/BrandArtwork';
import {
  AdminCategoriesTab,
  AdminInventoryTab,
  AdminProductsTab,
  AdminVpsTab,
} from '@/components/admin/AdminCatalogTabs';
import {
  AdminBannersTab,
  AdminCouponsTab,
  AdminSettingsTab,
  AdminUsersAndDepositsTab,
} from '@/components/admin/AdminMarketingAndSystemTabs';
import {
  AdminOrdersTab,
  AdminOverviewTab,
} from '@/components/admin/AdminOverviewAndOrders';
import { broadcastStoreMutation, useLiveSync } from '@/lib/use-live-sync';
import type { AdminStoreSnapshot, PublicUser } from '@/lib/types';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'inventory'
  | 'categories'
  | 'vps'
  | 'coupons'
  | 'banners'
  | 'users'
  | 'settings';

const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'orders', label: 'Đơn hàng', icon: ShoppingBag },
  { id: 'products', label: 'Sản phẩm', icon: Package },
  { id: 'inventory', label: 'Kho Key / TK tự động', icon: KeyRound },
  { id: 'categories', label: 'Danh mục', icon: FolderKanban },
  { id: 'vps', label: 'VPS Cloud', icon: Server },
  { id: 'coupons', label: 'Mã giảm giá', icon: Tag },
  { id: 'banners', label: 'Banner & Slider', icon: ImageIcon },
  { id: 'users', label: 'Khách hàng & Nạp ví', icon: Users },
  { id: 'settings', label: 'Cài đặt hệ thống', icon: Settings },
];

export function AdminDashboardClient({
  initialAdmin,
  initialSnapshot,
}: {
  initialAdmin: PublicUser | null;
  initialSnapshot: AdminStoreSnapshot | null;
}) {
  const [adminUser, setAdminUser] = useState<PublicUser | null>(initialAdmin);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; msg: string; type: 'success' | 'error' } | null>(
    null
  );

  // Login Gate Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const notify = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, msg, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  }, []);

  const { data: state, connected, refresh } = useLiveSync<AdminStoreSnapshot>({
    endpoint: '/api/admin/state',
    initialData: initialSnapshot,
    pollIntervalMs: 2500,
    enabled: Boolean(adminUser && adminUser.role === 'admin'),
  });

  // Notify Admin in real time whenever a customer places an order or confirms payment
  const prevOrderSigRef = useRef<string | null>(null);
  useEffect(() => {
    if (!state) return;
    const sig = state.orders
      .map((o) => `${o.id}:${o.status}:${o.customerConfirmedPayment ? 1 : 0}`)
      .join('|');
    if (prevOrderSigRef.current !== null && prevOrderSigRef.current !== sig) {
      const latest = state.orders[0];
      if (latest && (latest.status === 'pending_payment' || latest.status === 'processing')) {
        notify(
          latest.customerConfirmedPayment
            ? `Khách báo đã chuyển khoản đơn ${latest.orderCode} (${latest.customerName}) — Kiểm tra tiền vào để gửi đơn!`
            : `Đơn hàng mới ${latest.orderCode} từ ${latest.customerName}!`
        );
      }
    }
    prevOrderSigRef.current = sig;
  }, [state, notify]);

  const handleMutated = useCallback(
    (version?: number) => {
      broadcastStoreMutation(version);
      void refresh();
    },
    [refresh]
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as { user?: PublicUser; error?: string };
      if (!res.ok || !json.user) {
        setLoginError(json.error || 'Đăng nhập thất bại.');
        return;
      }
      if (json.user.role !== 'admin') {
        setLoginError('Tài khoản này không có quyền Quản trị viên.');
        return;
      }
      setAdminUser(json.user);
      notify(`Xin chào Quản trị viên ${json.user.name}!`);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setAdminUser(null);
  };

  if (!adminUser || adminUser.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Shopminh247Logo size={32} />
              <div>
                <h1 className="text-lg font-extrabold text-slate-900">Shopminh247 Admin</h1>
                <p className="text-xs text-slate-500">Trang quản trị đồng bộ thời gian thực</p>
              </div>
            </div>
            <Link
              href="/"
              className="text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              Về trang chủ
            </Link>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email Quản trị</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@shopminh247.vn"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mật khẩu</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            {loginError && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-xl bg-[#1F2D3D] py-2.5 text-xs font-bold text-white hover:bg-[#111827] disabled:opacity-60"
            >
              {loggingIn ? 'Đang xác thực...' : 'Đăng nhập Quản trị viên'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const pendingOrdersCount =
    state?.orders.filter((o) => o.status === 'processing' || o.status === 'pending_payment')
      .length || 0;
  const pendingDepositsCount =
    state?.deposits.filter((d) => d.status === 'pending').length || 0;

  return (
    <div className="min-h-screen flex bg-[#F4F6F9] text-slate-900">
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-[60] max-w-sm rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-xl ${
            toast.type === 'error' ? 'bg-rose-600' : 'bg-[#1F2D3D]'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Dark Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#16202C] text-slate-200 transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <Shopminh247Logo dark size={28} />
            <div>
              <span className="block text-sm font-extrabold text-white">
                {state?.settings.brandName || 'Shopminh247'}
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                Admin Center
              </span>
            </div>
          </Link>
          <button
            type="button"
            aria-label="Đóng sidebar"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded p-1 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badge =
              item.id === 'orders'
                ? pendingOrdersCount
                : item.id === 'users'
                  ? pendingDepositsCount
                  : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {badge > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active ? 'bg-rose-500 text-white' : 'bg-amber-400 text-slate-950'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-2 text-xs">
          <div className="rounded-xl bg-white/5 p-3">
            <p className="font-bold text-white truncate">{adminUser.name}</p>
            <p className="text-[11px] text-slate-400 truncate">{adminUser.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 py-2 font-semibold text-slate-200 hover:bg-white/10"
          >
            <LogOut className="h-3.5 w-3.5" /> Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 sm:px-6 backdrop-blur">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Mở menu quản trị"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg p-1.5 text-slate-700 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base font-extrabold text-slate-900">
                {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
              </h1>
              <p className="hidden sm:block text-[11px] text-slate-500">
                Mọi thay đổi được đồng bộ trực tiếp sang trang bán hàng Shopminh247
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
              <span
                className={`h-2 w-2 rounded-full ${
                  connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'
                }`}
              />
              Live Sync v{state?.version ?? 0}
            </span>
            <span
              title="Chế độ lưu trữ dữ liệu"
              className="hidden md:inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600"
            >
              <Database className="h-3 w-3" />
              {state?.storageMode === 'redis' ? 'Cloud Redis' : 'Local JSON'}
            </span>
            <button
              type="button"
              onClick={() => void refresh()}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
              aria-label="Đồng bộ ngay"
              title="Đồng bộ ngay"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F2D3D] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#111827]"
            >
              <span>Xem cửa hàng</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          {!state ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
              Đang tải dữ liệu đồng bộ từ hệ thống Shopminh247...
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <AdminOverviewTab
                  state={state}
                  onNavigateTab={(tab) => setActiveTab(tab as AdminTab)}
                />
              )}
              {activeTab === 'orders' && (
                <AdminOrdersTab
                  orders={state.orders}
                  onMutated={handleMutated}
                  onNotify={notify}
                />
              )}
              {activeTab === 'products' && (
                <AdminProductsTab
                  products={state.products}
                  categories={state.categories}
                  onMutated={handleMutated}
                  onNotify={notify}
                />
              )}
              {activeTab === 'inventory' && (
                <AdminInventoryTab
                  products={state.products}
                  inventory={state.inventory}
                  onMutated={handleMutated}
                  onNotify={notify}
                />
              )}
              {activeTab === 'categories' && (
                <AdminCategoriesTab
                  categories={state.categories}
                  products={state.products}
                  onMutated={handleMutated}
                  onNotify={notify}
                />
              )}
              {activeTab === 'vps' && (
                <AdminVpsTab
                  vpsPlans={state.vpsPlans}
                  onMutated={handleMutated}
                  onNotify={notify}
                />
              )}
              {activeTab === 'coupons' && (
                <AdminCouponsTab
                  coupons={state.coupons}
                  onMutated={handleMutated}
                  onNotify={notify}
                />
              )}
              {activeTab === 'banners' && (
                <AdminBannersTab
                  banners={state.banners}
                  onMutated={handleMutated}
                  onNotify={notify}
                />
              )}
              {activeTab === 'users' && (
                <AdminUsersAndDepositsTab
                  users={state.users}
                  deposits={state.deposits}
                  onMutated={handleMutated}
                  onNotify={notify}
                />
              )}
              {activeTab === 'settings' && (
                <AdminSettingsTab
                  state={state}
                  onMutated={handleMutated}
                  onNotify={notify}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
