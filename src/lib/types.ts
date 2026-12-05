export type ProductArtworkKey =
  | 'antigravity'
  | 'capcut'
  | 'codex'
  | 'cursor'
  | 'chatgpt'
  | 'canva'
  | 'custom';

export type DeliveryType = 'auto' | 'manual';

export interface Category {
  id: string;
  slug: string;
  name: string;
  iconKey: ProductArtworkKey;
  description: string;
  sortOrder: number;
  active: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  price: number;
  originalPrice?: number;
  deliveryType: DeliveryType;
  stockCount: number;
  soldCount: number;
  isHot: boolean;
  active: boolean;
  artworkKey: ProductArtworkKey;
  imageUrl?: string;
  shortDescription: string;
  description: string;
  warranty: string;
  durationLabel: string;
  createdAt: string;
  updatedAt: string;
}

export interface DigitalInventoryItem {
  id: string;
  productId: string;
  payload: string;
  note?: string;
  status: 'available' | 'sold';
  orderId?: string;
  createdAt: string;
  soldAt?: string;
}

export interface VpsPlan {
  id: string;
  slug: string;
  name: string;
  monthlyPrice: number;
  tagline: string;
  cpu: string;
  ram: string;
  ssd: string;
  osSummary: string;
  osOptions: string[];
  bandwidth: string;
  isPopular: boolean;
  active: boolean;
  stockCount: number;
  sortOrder: number;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minOrder: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  expiresAt?: string;
  description: string;
}

export interface BannerSlide {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  ctaText: string;
  ctaLink: string;
  theme: 'cursor' | 'antigravity' | 'vps' | 'custom';
  imageUrl?: string;
  highlights: string[];
  active: boolean;
  sortOrder: number;
}

export type OrderStatus =
  | 'pending_payment'
  | 'processing'
  | 'completed'
  | 'cancelled'
  | 'refunded';

export type PaymentMethod = 'vietqr' | 'wallet';

export interface OrderItem {
  itemType: 'product' | 'vps';
  itemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  deliveryType: DeliveryType;
  artworkKey?: ProductArtworkKey;
  vpsOs?: string;
  vpsMonths?: number;
  deliveredCredentials: string[];
}

export interface Order {
  id: string;
  orderCode: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerNote?: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  total: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  customerConfirmedPayment?: boolean;
  customerConfirmedAt?: string;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: 'admin' | 'customer';
  balance: number;
  createdAt: string;
}

export type PublicUser = Omit<User, 'passwordHash'>;

export interface DepositRequest {
  id: string;
  code: string;
  userId: string;
  userName: string;
  userEmail: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  processedAt?: string;
}

export interface SiteSettings {
  brandName: string;
  tagline: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  announcementText: string;
  announcementActive: boolean;
  maintenanceMode: boolean;
  zaloUrl: string;
  telegramUrl: string;
  facebookUrl: string;
  supportEmail: string;
  workingHours: string;
  bankBin: string;
  bankName: string;
  bankAccountNo: string;
  bankAccountName: string;
}

export interface ActivityLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  details: string;
  createdAt: string;
}

export interface StoreState {
  version: number;
  updatedAt: string;
  settings: SiteSettings;
  categories: Category[];
  products: Product[];
  inventory: DigitalInventoryItem[];
  vpsPlans: VpsPlan[];
  coupons: Coupon[];
  banners: BannerSlide[];
  orders: Order[];
  users: User[];
  deposits: DepositRequest[];
  logs: ActivityLog[];
}

export interface PublicStoreSnapshot {
  version: number;
  updatedAt: string;
  storageMode: 'redis' | 'file';
  settings: SiteSettings;
  categories: Category[];
  products: Product[];
  vpsPlans: VpsPlan[];
  banners: BannerSlide[];
  activeCouponsCount: number;
}

export interface AdminStoreSnapshot {
  version: number;
  updatedAt: string;
  storageMode: 'redis' | 'file';
  settings: SiteSettings;
  categories: Category[];
  products: Product[];
  inventory: DigitalInventoryItem[];
  vpsPlans: VpsPlan[];
  coupons: Coupon[];
  banners: BannerSlide[];
  orders: Order[];
  users: PublicUser[];
  deposits: DepositRequest[];
  logs: ActivityLog[];
}

export interface CartItem {
  key: string;
  itemType: 'product' | 'vps';
  itemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  artworkKey?: ProductArtworkKey;
  imageUrl?: string;
  deliveryType: DeliveryType;
  vpsOs?: string;
  vpsMonths?: number;
}
