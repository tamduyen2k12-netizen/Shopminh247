'use client';

import { useState } from 'react';
import { Copy, KeyRound, UserPlus, Wallet, X } from 'lucide-react';
import { buildVietQrUrl, formatVnd } from '@/lib/format';
import { broadcastStoreMutation } from '@/lib/use-live-sync';
import type { DepositRequest, PublicUser, SiteSettings } from '@/lib/types';

export function AuthModal({
  open,
  onClose,
  onAuthenticated,
}: {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (user: PublicUser) => void;
}) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login' ? { email, password } : { name, phone, email, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { user?: PublicUser; error?: string };
      if (!res.ok || !json.user) {
        setError(json.error || 'Đăng nhập thất bại.');
        return;
      }
      broadcastStoreMutation();
      onAuthenticated(json.user);
      onClose();
    } catch {
      setError('Không thể kết nối máy chủ.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Đăng nhập hoặc đăng ký Shopminh247"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-900">
            {mode === 'login' ? 'Đăng nhập Shopminh247' : 'Tạo tài khoản mới'}
          </h2>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`rounded-lg py-1.5 text-xs font-bold transition ${
              mode === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`rounded-lg py-1.5 text-xs font-bold transition ${
              mode === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Đăng ký
          </button>
        </div>

        <form onSubmit={submit} className="mt-4 space-y-3">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ và tên
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nguyễn Minh Anh"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Số điện thoại / Zalo
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0912345678"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                />
              </div>
            </>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ban@email.com"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Mật khẩu</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1F2D3D] py-2.5 text-xs font-bold text-white hover:bg-[#111827] disabled:opacity-60"
          >
            {mode === 'login' ? (
              <>
                <KeyRound className="h-4 w-4" />
                {loading ? 'Đang đăng nhập...' : 'Đăng nhập ngay'}
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                {loading ? 'Đang tạo tài khoản...' : 'Đăng ký tài khoản'}
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

const PRESET_AMOUNTS = [50000, 100000, 200000, 500000];

export function WalletDepositModal({
  open,
  onClose,
  user,
  settings,
  onNotify,
}: {
  open: boolean;
  onClose: () => void;
  user: PublicUser | null;
  settings: SiteSettings;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [amount, setAmount] = useState(100000);
  const [createdDeposit, setCreatedDeposit] = useState<DepositRequest | null>(null);
  const [loading, setLoading] = useState(false);

  if (!open || !user) return null;

  const createDeposit = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/deposits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount }),
      });
      const json = (await res.json()) as {
        deposit?: DepositRequest;
        version?: number;
        error?: string;
      };
      if (!res.ok || !json.deposit) {
        onNotify(json.error || 'Không thể tạo lệnh nạp tiền.', 'error');
        return;
      }
      broadcastStoreMutation(json.version);
      setCreatedDeposit(json.deposit);
      onNotify(`Đã tạo lệnh nạp ${formatVnd(amount)} — Số dư sẽ được cộng ngay khi tiền vào!`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Nạp tiền vào ví Shopminh247"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-extrabold text-slate-900">Nạp tiền vào ví</h2>
          </div>
          <button
            type="button"
            aria-label="Đóng"
            onClick={() => {
              setCreatedDeposit(null);
              onClose();
            }}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 rounded-xl bg-slate-50 p-3 flex items-center justify-between text-xs">
          <span className="text-slate-500">Số dư hiện tại</span>
          <span className="text-sm font-extrabold text-emerald-700">{formatVnd(user.balance)}</span>
        </div>

        {createdDeposit ? (
          <div className="mt-4 space-y-3 text-center">
            <div className="mx-auto w-48 overflow-hidden rounded-xl border border-slate-200 p-2 bg-white">
              <img
                src={buildVietQrUrl({
                  bankBin: settings.bankBin,
                  accountNo: settings.bankAccountNo,
                  accountName: settings.bankAccountName,
                  amount: createdDeposit.amount,
                  transferContent: createdDeposit.code,
                })}
                alt={`VietQR nạp tiền ${createdDeposit.code}`}
                className="w-full h-auto"
              />
            </div>
            <div className="rounded-xl border border-slate-200 p-3 text-left text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Số tiền nạp</span>
                <span className="font-bold text-slate-900">{formatVnd(createdDeposit.amount)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Nội dung CK</span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(createdDeposit.code);
                    onNotify('Đã sao chép mã nạp tiền!');
                  }}
                  className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 font-bold text-amber-900"
                >
                  {createdDeposit.code} <Copy className="h-3 w-3" />
                </button>
              </div>
            </div>
            <p className="text-[11.5px] text-slate-500">
              Hệ thống đã ghi nhận yêu cầu nạp tiền. Số dư ví của bạn sẽ tự động cập nhật ngay khi
              tiền vào!
            </p>
            <button
              type="button"
              onClick={() => {
                setCreatedDeposit(null);
                onClose();
              }}
              className="w-full rounded-xl bg-[#1F2D3D] py-2.5 text-xs font-bold text-white"
            >
              Đóng
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {PRESET_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmount(val)}
                  className={`rounded-xl border py-2 text-xs font-bold transition ${
                    amount === val
                      ? 'border-[#1F2D3D] bg-slate-900 text-white'
                      : 'border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {formatVnd(val)}
                </button>
              ))}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Hoặc nhập số tiền khác (VNĐ)
              </label>
              <input
                type="number"
                min={10000}
                step={10000}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-bold focus:border-slate-900 focus:outline-none"
              />
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={createDeposit}
              className="w-full rounded-xl bg-[#1F2D3D] py-2.5 text-xs font-bold text-white hover:bg-[#111827] disabled:opacity-60"
            >
              {loading ? 'Đang tạo mã VietQR...' : `Tạo mã VietQR nạp ${formatVnd(amount)}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
