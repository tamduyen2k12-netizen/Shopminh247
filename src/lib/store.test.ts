import { describe, expect, it } from 'vitest';
import { verifyPassword } from './crypto';
import { createInitialStoreState } from './seed';
import {
  calculateCouponDiscount,
  confirmCustomerPaymentInState,
  placeOrderInState,
  toPublicSnapshot,
  updateOrderStatusInState,
} from './store';

describe('Shopminh247 store business invariants', () => {
  it('sanitizes sensitive fields in public snapshot and configures admin password', () => {
    const state = createInitialStoreState();
    const pub = toPublicSnapshot(state);

    expect(pub.settings.brandName).toBe('Shopminh247');
    expect(pub.categories.length).toBeGreaterThanOrEqual(6);
    expect(pub.products.length).toBeGreaterThanOrEqual(10);
    expect(pub.vpsPlans.length).toBe(4);
    expect('users' in pub).toBe(false);
    expect('inventory' in pub).toBe(false);
    expect('orders' in pub).toBe(false);

    const admin = state.users.find((u) => u.role === 'admin')!;
    expect(verifyPassword('Talinh2504@@', admin.passwordHash)).toBe(true);
    expect(verifyPassword('Admin@247', admin.passwordHash)).toBe(false);
  });

  it('validates percent and fixed coupons accurately', () => {
    const state = createInitialStoreState();
    const minh247 = state.coupons.find((c) => c.code === 'MINH247');
    const sinhvien = state.coupons.find((c) => c.code === 'SINHVIEN');

    expect(calculateCouponDiscount(minh247, 100000)).toEqual({
      valid: true,
      discount: 10000,
    });
    expect(calculateCouponDiscount(minh247, 30000).valid).toBe(false);
    expect(calculateCouponDiscount(sinhvien, 90000)).toEqual({
      valid: true,
      discount: 15000,
    });
    expect(calculateCouponDiscount(undefined, 100000).valid).toBe(false);
  });

  it('holds order until Admin confirms receipt of funds even after customer confirms payment', () => {
    const state = createInitialStoreState();
    const prod = state.products.find((p) => p.id === 'prod_gemini_pro')!;
    const initialStock = prod.stockCount;

    // 1. Customer places VietQR order
    const order = placeOrderInState(state, {
      customerName: 'Nguyễn Minh',
      customerEmail: 'minh@example.com',
      customerPhone: '0912345678',
      paymentMethod: 'vietqr',
      couponCode: 'MINH247',
      items: [{ itemType: 'product', itemId: 'prod_gemini_pro', quantity: 1 }],
    });

    expect(order.status).toBe('pending_payment');
    expect(order.total).toBe(89100);
    expect(order.items[0].deliveredCredentials.length).toBe(0);
    expect(prod.stockCount).toBe(initialStock - 1);

    // 2. Customer clicks "Tôi đã chuyển khoản" -> still waits for Admin, zero credentials delivered!
    confirmCustomerPaymentInState(state, order.id, order.customerName);
    expect(order.status).toBe('processing');
    expect(order.customerConfirmedPayment).toBe(true);
    expect(order.items[0].deliveredCredentials.length).toBe(0);

    // 3. Admin confirms money arrived & marks completed -> credentials now allocated and delivered!
    updateOrderStatusInState(state, order.id, { status: 'completed' }, 'Admin');
    expect(order.status).toBe('completed');
    expect(order.items[0].deliveredCredentials.length).toBe(1);
    expect(prod.stockCount).toBe(initialStock - 1);
  });

  it('holds wallet orders in processing until Admin approves and allocates credentials', () => {
    const state = createInitialStoreState();
    const user = state.users.find((u) => u.id === 'usr_demo')!;
    const initialBalance = user.balance;
    const prod = state.products.find((p) => p.id === 'prod_gemini_pro')!;
    const initialStock = prod.stockCount;

    const order = placeOrderInState(state, {
      userId: user.id,
      customerName: user.name,
      customerEmail: user.email,
      customerPhone: user.phone,
      paymentMethod: 'wallet',
      couponCode: 'MINH247',
      items: [{ itemType: 'product', itemId: 'prod_gemini_pro', quantity: 1 }],
    });

    expect(order.status).toBe('processing');
    expect(order.items[0].deliveredCredentials.length).toBe(0);
    expect(user.balance).toBe(initialBalance - 89100);
    expect(prod.stockCount).toBe(initialStock - 1);

    updateOrderStatusInState(state, order.id, { status: 'completed' }, 'Admin');
    expect(order.status).toBe('completed');
    expect(order.items[0].deliveredCredentials.length).toBe(1);
  });

  it('rejects out-of-stock products and insufficient wallet balance', () => {
    const state = createInitialStoreState();
    expect(() =>
      placeOrderInState(state, {
        userId: 'usr_demo',
        customerName: 'Test',
        customerEmail: 't@test.vn',
        customerPhone: '0900000000',
        paymentMethod: 'wallet',
        items: [{ itemType: 'product', itemId: 'prod_cursor_500', quantity: 1 }],
      })
    ).toThrow(/chỉ còn 0/);

    expect(() =>
      placeOrderInState(state, {
        userId: 'usr_demo',
        customerName: 'Test',
        customerEmail: 't@test.vn',
        customerPhone: '0900000000',
        paymentMethod: 'wallet',
        items: [{ itemType: 'product', itemId: 'prod_cursor_2500', quantity: 5 }],
      })
    ).toThrow(/Số dư ví không đủ/);
  });

  it('refunds wallet balance and restores stock when admin refunds an order', () => {
    const state = createInitialStoreState();
    const user = state.users.find((u) => u.id === 'usr_demo')!;
    const cursor = state.products.find((p) => p.id === 'prod_cursor_1000')!;
    const initialStock = cursor.stockCount;
    const initialBalance = user.balance;

    const order = placeOrderInState(state, {
      userId: user.id,
      customerName: user.name,
      customerEmail: user.email,
      customerPhone: user.phone,
      paymentMethod: 'wallet',
      items: [{ itemType: 'product', itemId: 'prod_cursor_1000', quantity: 1 }],
    });

    expect(order.status).toBe('processing');
    expect(cursor.stockCount).toBe(initialStock - 1);
    expect(user.balance).toBe(initialBalance - 185000);

    updateOrderStatusInState(state, order.id, { status: 'refunded' }, 'Admin');

    expect(order.status).toBe('refunded');
    expect(cursor.stockCount).toBe(initialStock);
    expect(user.balance).toBe(initialBalance);
  });
});
