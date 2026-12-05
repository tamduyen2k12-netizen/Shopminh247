import fs from 'node:fs/promises';
import path from 'node:path';
import { generateId, generateOrderCode } from './crypto';
import { createInitialStoreState } from './seed';
import type {
  AdminStoreSnapshot,
  Coupon,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PublicStoreSnapshot,
  PublicUser,
  StoreState,
  User,
} from './types';

export interface StoreChangeEvent {
  version: number;
  updatedAt: string;
  reason: string;
}

type StoreListener = (event: StoreChangeEvent) => void;

interface GlobalStoreRuntime {
  cache: StoreState | null;
  lock: Promise<void>;
  listeners: Set<StoreListener>;
}

const globalForStore = globalThis as typeof globalThis & {
  __shopminh247Runtime?: GlobalStoreRuntime;
};

const runtime: GlobalStoreRuntime =
  globalForStore.__shopminh247Runtime ??
  (globalForStore.__shopminh247Runtime = {
    cache: null,
    lock: Promise.resolve(),
    listeners: new Set<StoreListener>(),
  });

const REDIS_STORE_KEY = 'shopminh247:store:v1';

function getRedisConfig(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
  if (url && token) {
    return { url: url.replace(/\/$/, ''), token };
  }
  return null;
}

export function getStorageMode(): 'redis' | 'file' {
  return getRedisConfig() ? 'redis' : 'file';
}

function getLocalStorePath(): string {
  if (process.env.SHOPMINH247_STORE_PATH) {
    return process.env.SHOPMINH247_STORE_PATH;
  }
  if (process.env.VERCEL === '1') {
    return path.join('/tmp', 'shopminh247-store.json');
  }
  return path.join(process.cwd(), 'data', 'store.json');
}

async function readFromRedis(cfg: { url: string; token: string }): Promise<StoreState | null> {
  try {
    const res = await fetch(`${cfg.url}/get/${encodeURIComponent(REDIS_STORE_KEY)}`, {
      headers: { Authorization: `Bearer ${cfg.token}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: string | null };
    if (!data.result) return null;
    return JSON.parse(data.result) as StoreState;
  } catch {
    return null;
  }
}

async function writeToRedis(
  cfg: { url: string; token: string },
  state: StoreState
): Promise<boolean> {
  try {
    const res = await fetch(`${cfg.url}/set/${encodeURIComponent(REDIS_STORE_KEY)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(JSON.stringify(state)),
      cache: 'no-store',
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function readFromFile(): Promise<StoreState | null> {
  const filePath = getLocalStorePath();
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw) as StoreState;
  } catch {
    return null;
  }
}

async function writeToFile(state: StoreState): Promise<void> {
  const filePath = getLocalStorePath();
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tempPath = `${filePath}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(state, null, 2), 'utf8');
  await fs.rename(tempPath, filePath);
}

async function loadStateFromPersistence(): Promise<StoreState> {
  const redisCfg = getRedisConfig();
  if (redisCfg) {
    const remote = await readFromRedis(redisCfg);
    if (remote && typeof remote.version === 'number') {
      runtime.cache = remote;
      return remote;
    }
    const seeded = runtime.cache ?? createInitialStoreState();
    await writeToRedis(redisCfg, seeded);
    runtime.cache = seeded;
    return seeded;
  }

  if (runtime.cache) {
    return runtime.cache;
  }

  const fromDisk = await readFromFile();
  if (fromDisk && typeof fromDisk.version === 'number') {
    runtime.cache = fromDisk;
    return fromDisk;
  }

  const seeded = createInitialStoreState();
  runtime.cache = seeded;
  try {
    await writeToFile(seeded);
  } catch {
    // Keep in-memory state if environment restricts filesystem writes
  }
  return seeded;
}

async function persistState(state: StoreState): Promise<void> {
  runtime.cache = state;
  const redisCfg = getRedisConfig();
  if (redisCfg) {
    await writeToRedis(redisCfg, state);
    return;
  }
  try {
    await writeToFile(state);
  } catch {
    // Keep in-memory cache intact on ephemeral read-only hosts
  }
}

export function subscribeStoreEvents(listener: StoreListener): () => void {
  runtime.listeners.add(listener);
  return () => {
    runtime.listeners.delete(listener);
  };
}

function emitStoreChange(event: StoreChangeEvent): void {
  for (const listener of runtime.listeners) {
    try {
      listener(event);
    } catch {
      // Ignore individual subscriber delivery errors
    }
  }
}

async function withStoreLock<T>(fn: () => Promise<T>): Promise<T> {
  const previous = runtime.lock;
  let release!: () => void;
  runtime.lock = new Promise<void>((resolve) => {
    release = resolve;
  });
  await previous;
  try {
    return await fn();
  } finally {
    release();
  }
}

export async function getStoreState(): Promise<StoreState> {
  return loadStateFromPersistence();
}

export async function mutateStore<T>(
  reason: string,
  mutator: (state: StoreState) => T | Promise<T>
): Promise<{ result: T; state: StoreState }> {
  return withStoreLock(async () => {
    const state = await loadStateFromPersistence();
    const cloned = structuredClone(state);
    const result = await mutator(cloned);
    cloned.version += 1;
    cloned.updatedAt = new Date().toISOString();
    await persistState(cloned);
    emitStoreChange({
      version: cloned.version,
      updatedAt: cloned.updatedAt,
      reason,
    });
    return { result, state: cloned };
  });
}

export function resetStoreCacheForTests(): void {
  runtime.cache = null;
}

export function toPublicUser(user: User): PublicUser {
  const { passwordHash: _omitted, ...safe } = user;
  void _omitted;
  return safe;
}

export function toPublicSnapshot(state: StoreState): PublicStoreSnapshot {
  return {
    version: state.version,
    updatedAt: state.updatedAt,
    storageMode: getStorageMode(),
    settings: state.settings,
    categories: state.categories
      .filter((c) => c.active)
      .sort((a, b) => a.sortOrder - b.sortOrder),
    products: state.products.filter((p) => p.active),
    vpsPlans: state.vpsPlans
      .filter((v) => v.active)
      .sort((a, b) => a.sortOrder - b.sortOrder),
    banners: state.banners
      .filter((b) => b.active)
      .sort((a, b) => a.sortOrder - b.sortOrder),
    activeCouponsCount: state.coupons.filter((c) => c.active).length,
  };
}

export function toAdminSnapshot(state: StoreState): AdminStoreSnapshot {
  return {
    version: state.version,
    updatedAt: state.updatedAt,
    storageMode: getStorageMode(),
    settings: state.settings,
    categories: [...state.categories].sort((a, b) => a.sortOrder - b.sortOrder),
    products: [...state.products],
    inventory: [...state.inventory],
    vpsPlans: [...state.vpsPlans].sort((a, b) => a.sortOrder - b.sortOrder),
    coupons: [...state.coupons],
    banners: [...state.banners].sort((a, b) => a.sortOrder - b.sortOrder),
    orders: [...state.orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    users: state.users.map(toPublicUser),
    deposits: [...state.deposits].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    logs: [...state.logs].slice(0, 100),
  };
}

export function appendLog(
  state: StoreState,
  actor: string,
  action: string,
  target: string,
  details: string
): void {
  state.logs.unshift({
    id: generateId('log'),
    actor,
    action,
    target,
    details,
    createdAt: new Date().toISOString(),
  });
  if (state.logs.length > 200) {
    state.logs.length = 200;
  }
}

export function syncProductAutoStock(state: StoreState, productId: string): void {
  const product = state.products.find((p) => p.id === productId);
  if (!product || product.deliveryType !== 'auto') return;
  const hasAnyVaultItems = state.inventory.some((item) => item.productId === productId);
  if (!hasAnyVaultItems) return;
  const availableCount = state.inventory.filter(
    (item) => item.productId === productId && item.status === 'available'
  ).length;
  const reservedUnallocated = state.orders
    .filter((o) => o.status === 'pending_payment' || o.status === 'processing')
    .reduce((sum, o) => {
      for (const item of o.items) {
        if (item.itemType === 'product' && item.itemId === productId) {
          sum += Math.max(0, item.quantity - item.deliveredCredentials.length);
        }
      }
      return sum;
    }, 0);
  product.stockCount = Math.max(0, availableCount - reservedUnallocated);
  product.updatedAt = new Date().toISOString();
}

export function calculateCouponDiscount(
  coupon: Coupon | undefined,
  subtotal: number,
  nowMs = Date.now()
): { valid: boolean; discount: number; error?: string } {
  if (!coupon) {
    return { valid: false, discount: 0, error: 'Mã giảm giá không tồn tại.' };
  }
  if (!coupon.active) {
    return { valid: false, discount: 0, error: 'Mã giảm giá đang tạm ngưng.' };
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < nowMs) {
    return { valid: false, discount: 0, error: 'Mã giảm giá đã hết hạn.' };
  }
  if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
    return { valid: false, discount: 0, error: 'Mã giảm giá đã hết lượt sử dụng.' };
  }
  if (subtotal < coupon.minOrder) {
    return {
      valid: false,
      discount: 0,
      error: `Đơn tối thiểu ${coupon.minOrder.toLocaleString('vi-VN')}₫ để áp dụng mã này.`,
    };
  }

  const rawDiscount =
    coupon.type === 'percent'
      ? Math.round((subtotal * Math.min(100, Math.max(0, coupon.value))) / 100)
      : Math.max(0, Math.round(coupon.value));

  return {
    valid: true,
    discount: Math.min(subtotal, rawDiscount),
  };
}

export interface PlaceOrderInput {
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerNote?: string;
  paymentMethod: PaymentMethod;
  couponCode?: string;
  instantConfirmPayment?: boolean;
  items: Array<{
    itemType: 'product' | 'vps';
    itemId: string;
    quantity: number;
    vpsOs?: string;
    vpsMonths?: number;
  }>;
}

export function getVpsCycleMultiplier(months: number): { months: number; discountRate: number } {
  if (months >= 12) return { months: 12, discountRate: 0.15 };
  if (months >= 6) return { months: 6, discountRate: 0.1 };
  if (months >= 3) return { months: 3, discountRate: 0.05 };
  return { months: 1, discountRate: 0 };
}

function allocateAutoDeliveryKeys(
  state: StoreState,
  order: Order
): void {
  const now = new Date().toISOString();
  for (const item of order.items) {
    if (item.itemType !== 'product' || item.deliveryType !== 'auto') continue;
    const needed = item.quantity - item.deliveredCredentials.length;
    if (needed <= 0) continue;

    const available = state.inventory.filter(
      (inv) => inv.productId === item.itemId && inv.status === 'available'
    );
    const toTake = available.slice(0, needed);
    for (const inv of toTake) {
      inv.status = 'sold';
      inv.orderId = order.id;
      inv.soldAt = now;
      item.deliveredCredentials.push(inv.payload);
    }
    syncProductAutoStock(state, item.itemId);
  }
}

export function placeOrderInState(state: StoreState, input: PlaceOrderInput): Order {
  if (!input.items || input.items.length === 0) {
    throw new Error('Giỏ hàng đang trống.');
  }
  const customerName = input.customerName.trim();
  const customerEmail = input.customerEmail.trim().toLowerCase();
  const customerPhone = input.customerPhone.trim();
  if (!customerName || !customerEmail || !customerPhone) {
    throw new Error('Vui lòng nhập đầy đủ họ tên, email và số điện thoại.');
  }

  const orderItems: OrderItem[] = [];
  let subtotal = 0;

  for (const reqItem of input.items) {
    const qty = Math.floor(Number(reqItem.quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > 50) {
      throw new Error('Số lượng sản phẩm không hợp lệ.');
    }

    if (reqItem.itemType === 'product') {
      const product = state.products.find((p) => p.id === reqItem.itemId && p.active);
      if (!product) {
        throw new Error('Sản phẩm không tồn tại hoặc đã ngừng bán.');
      }
      if (product.stockCount < qty) {
        throw new Error(`Sản phẩm "${product.name}" chỉ còn ${product.stockCount} trong kho.`);
      }
      orderItems.push({
        itemType: 'product',
        itemId: product.id,
        name: product.name,
        quantity: qty,
        unitPrice: product.price,
        deliveryType: product.deliveryType,
        artworkKey: product.artworkKey,
        deliveredCredentials: [],
      });
      subtotal += product.price * qty;
    } else {
      const plan = state.vpsPlans.find((v) => v.id === reqItem.itemId && v.active);
      if (!plan) {
        throw new Error('Gói VPS không tồn tại hoặc đã ngừng cung cấp.');
      }
      if (plan.stockCount < qty) {
        throw new Error(`Gói VPS "${plan.name}" hiện tạm hết tài nguyên.`);
      }
      const { months, discountRate } = getVpsCycleMultiplier(Number(reqItem.vpsMonths || 1));
      const unitPrice = Math.round(plan.monthlyPrice * months * (1 - discountRate));
      const selectedOs =
        reqItem.vpsOs && plan.osOptions.includes(reqItem.vpsOs)
          ? reqItem.vpsOs
          : plan.osOptions[0] || 'Ubuntu 22.04 LTS';
      orderItems.push({
        itemType: 'vps',
        itemId: plan.id,
        name: `VPS ${plan.name} (${months} tháng)`,
        quantity: qty,
        unitPrice,
        deliveryType: 'manual',
        vpsOs: selectedOs,
        vpsMonths: months,
        deliveredCredentials: [],
      });
      subtotal += unitPrice * qty;
    }
  }

  let discount = 0;
  let appliedCoupon: Coupon | undefined;
  if (input.couponCode && input.couponCode.trim()) {
    const normalized = input.couponCode.trim().toUpperCase();
    const coupon = state.coupons.find((c) => c.code.toUpperCase() === normalized);
    const evalResult = calculateCouponDiscount(coupon, subtotal);
    if (!evalResult.valid) {
      throw new Error(evalResult.error || 'Mã giảm giá không hợp lệ.');
    }
    discount = evalResult.discount;
    appliedCoupon = coupon;
  }

  const total = Math.max(0, subtotal - discount);
  let payingUser: User | undefined;
  if (input.userId) {
    payingUser = state.users.find((u) => u.id === input.userId);
  }

  if (input.paymentMethod === 'wallet') {
    if (!payingUser) {
      throw new Error('Vui lòng đăng nhập để thanh toán bằng số dư ví.');
    }
    if (payingUser.balance < total) {
      throw new Error(
        `Số dư ví không đủ (hiện có ${payingUser.balance.toLocaleString('vi-VN')}₫, cần ${total.toLocaleString('vi-VN')}₫).`
      );
    }
    payingUser.balance -= total;
  }

  const now = new Date().toISOString();
  const order: Order = {
    id: generateId('ord'),
    orderCode: generateOrderCode('SM247'),
    userId: payingUser?.id,
    customerName,
    customerEmail,
    customerPhone,
    customerNote: input.customerNote?.trim() || undefined,
    items: orderItems,
    subtotal,
    discount,
    couponCode: appliedCoupon?.code,
    total,
    paymentMethod: input.paymentMethod,
    // Every customer order must wait for Admin to verify payment before delivery
    status: input.paymentMethod === 'wallet' ? 'processing' : 'pending_payment',
    customerConfirmedPayment: input.paymentMethod === 'wallet',
    customerConfirmedAt: input.paymentMethod === 'wallet' ? now : undefined,
    createdAt: now,
    updatedAt: now,
  };

  if (appliedCoupon) {
    appliedCoupon.usedCount += 1;
  }

  // Reserve stock immediately; digital vault keys are ONLY allocated when Admin marks completed
  for (const item of order.items) {
    if (item.itemType === 'product') {
      const product = state.products.find((p) => p.id === item.itemId);
      if (product) {
        product.stockCount = Math.max(0, product.stockCount - item.quantity);
        product.soldCount += item.quantity;
        product.updatedAt = now;
      }
    } else {
      const plan = state.vpsPlans.find((v) => v.id === item.itemId);
      if (plan) {
        plan.stockCount = Math.max(0, plan.stockCount - item.quantity);
      }
    }
  }

  state.orders.unshift(order);
  appendLog(
    state,
    customerName,
    'NEW_ORDER',
    order.orderCode,
    `Đơn mới ${order.orderCode} trị giá ${total.toLocaleString('vi-VN')}₫ (${order.paymentMethod === 'wallet' ? 'Ví' : 'VietQR'}) — đang chờ Admin xác nhận nhận tiền.`
  );

  return order;
}

export function confirmCustomerPaymentInState(
  state: StoreState,
  orderId: string,
  actor: string
): Order {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) {
    throw new Error('Không tìm thấy đơn hàng.');
  }
  if (order.status === 'completed' || order.status === 'cancelled' || order.status === 'refunded') {
    return order;
  }
  const now = new Date().toISOString();
  order.status = 'processing';
  order.customerConfirmedPayment = true;
  order.customerConfirmedAt = now;
  order.updatedAt = now;
  appendLog(
    state,
    actor,
    'PAYMENT_CONFIRMED_BY_CUSTOMER',
    order.orderCode,
    `Khách hàng báo đã chuyển khoản đơn ${order.orderCode} (${order.total.toLocaleString('vi-VN')}₫) — Chờ Admin kiểm tra tiền vào và duyệt gửi đơn.`
  );
  return order;
}

export function updateOrderStatusInState(
  state: StoreState,
  orderId: string,
  updates: {
    status?: OrderStatus;
    adminNote?: string;
    deliveredByItemIndex?: Record<number, string[]>;
  },
  actor: string
): Order {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) {
    throw new Error('Không tìm thấy đơn hàng.');
  }

  const prevStatus = order.status;
  if (typeof updates.adminNote === 'string') {
    order.adminNote = updates.adminNote;
  }

  if (updates.deliveredByItemIndex) {
    for (const [idxStr, creds] of Object.entries(updates.deliveredByItemIndex)) {
      const idx = Number(idxStr);
      if (Number.isInteger(idx) && order.items[idx]) {
        order.items[idx].deliveredCredentials = creds
          .map((c) => c.trim())
          .filter(Boolean);
      }
    }
  }

  if (updates.status && updates.status !== prevStatus) {
    order.status = updates.status;

    // Only allocate auto-delivery digital keys when Admin explicitly marks the order completed
    if (updates.status === 'completed') {
      allocateAutoDeliveryKeys(state, order);
    }

    if (updates.status === 'refunded' && prevStatus !== 'refunded' && order.userId) {
      const user = state.users.find((u) => u.id === order.userId);
      if (user) {
        user.balance += order.total;
      }
    }

    if (
      (updates.status === 'cancelled' || updates.status === 'refunded') &&
      prevStatus !== 'cancelled' &&
      prevStatus !== 'refunded'
    ) {
      for (const item of order.items) {
        if (item.itemType === 'product') {
          const prod = state.products.find((p) => p.id === item.itemId);
          if (prod) {
            const hasVault = state.inventory.some((inv) => inv.productId === prod.id);
            if (hasVault && prod.deliveryType === 'auto') {
              syncProductAutoStock(state, prod.id);
            } else {
              prod.stockCount += item.quantity;
            }
            prod.soldCount = Math.max(0, prod.soldCount - item.quantity);
          }
        } else {
          const plan = state.vpsPlans.find((v) => v.id === item.itemId);
          if (plan) {
            plan.stockCount += item.quantity;
          }
        }
      }
    }
  }

  order.updatedAt = new Date().toISOString();
  appendLog(
    state,
    actor,
    'UPDATE_ORDER',
    order.orderCode,
    `Cập nhật đơn ${order.orderCode}: ${prevStatus} → ${order.status}.`
  );
  return order;
}
