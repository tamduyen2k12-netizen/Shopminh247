'use client';

import { useState } from 'react';
import { Check, ChevronRight, Server, X } from 'lucide-react';
import { formatDailyPrice, formatVnd } from '@/lib/format';
import { getVpsCycleMultiplier } from '@/lib/store-pricing';
import type { VpsPlan } from '@/lib/types';

interface VpsSectionProps {
  plans: VpsPlan[];
  onOrderVps: (plan: VpsPlan, os: string, months: number, unitPrice: number) => void;
}

const CYCLES = [
  { months: 1, label: '1 tháng', badge: '' },
  { months: 3, label: '3 tháng', badge: '-5%' },
  { months: 6, label: '6 tháng', badge: '-10%' },
  { months: 12, label: '12 tháng', badge: '-15%' },
];

export function VpsSection({ plans, onOrderVps }: VpsSectionProps) {
  const [selectedPlan, setSelectedPlan] = useState<VpsPlan | null>(null);
  const [selectedOs, setSelectedOs] = useState<string>('');
  const [selectedMonths, setSelectedMonths] = useState<number>(1);

  if (plans.length === 0) return null;

  const openModal = (plan: VpsPlan) => {
    setSelectedPlan(plan);
    setSelectedOs(plan.osOptions[0] || 'Ubuntu 22.04 LTS');
    setSelectedMonths(1);
  };

  const confirmOrder = () => {
    if (!selectedPlan) return;
    const { months, discountRate } = getVpsCycleMultiplier(selectedMonths);
    const totalCyclePrice = Math.round(selectedPlan.monthlyPrice * months * (1 - discountRate));
    onOrderVps(selectedPlan, selectedOs, months, totalCyclePrice);
    setSelectedPlan(null);
  };

  return (
    <section id="vps-cloud" className="scroll-mt-20">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900">VPS Cloud</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Hạ tầng ổ cứng NVMe tốc độ cao, ổn định 99.9% uptime, cài lại OS miễn phí
          </p>
        </div>
        <a
          href="#vps-cloud"
          className="inline-flex items-center gap-0.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          Xem tất cả VPS <ChevronRight className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {plans.map((plan) => {
          const outOfStock = plan.stockCount <= 0;
          return (
            <div
              key={plan.id}
              className={`relative flex flex-col justify-between rounded-2xl bg-white p-5 transition-all ${
                plan.isPopular
                  ? 'border-2 border-[#1F2D3D] shadow-md'
                  : 'border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300'
              }`}
            >
              {plan.isPopular && (
                <span className="absolute top-3.5 right-3.5 rounded-full bg-rose-500 px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                  Phổ biến
                </span>
              )}

              <div>
                <p className="text-sm font-bold text-slate-900">{plan.name}</p>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-2xl font-extrabold tracking-tight text-slate-900">
                    {formatVnd(plan.monthlyPrice)}
                  </span>
                  <span className="text-xs text-slate-500">/ tháng</span>
                </div>
                <p className="mt-0.5 text-[11.5px] font-medium text-emerald-600">
                  Chỉ khoảng {formatDailyPrice(plan.monthlyPrice)}
                </p>

                <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-[13px] text-slate-700">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{plan.cpu}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{plan.ram}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{plan.ssd}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{plan.osSummary}</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => openModal(plan)}
                className={`mt-5 w-full rounded-xl py-2.5 text-xs font-semibold transition ${
                  outOfStock
                    ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                    : plan.isPopular
                      ? 'bg-[#1F2D3D] text-white hover:bg-[#111827]'
                      : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 hover:border-slate-400'
                }`}
              >
                {outOfStock ? 'Tạm hết tài nguyên' : 'Đặt mua ngay'}
              </button>
            </div>
          );
        })}
      </div>

      {/* VPS Configuration Modal */}
      {selectedPlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vps-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-800">
                  <Server className="h-5 w-5" />
                </span>
                <div>
                  <h3 id="vps-modal-title" className="text-base font-bold text-slate-900">
                    Cấu hình VPS {selectedPlan.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {selectedPlan.cpu} • {selectedPlan.ram} • {selectedPlan.ssd}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setSelectedPlan(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Hệ điều hành (OS)
                </label>
                <select
                  value={selectedOs}
                  onChange={(e) => setSelectedOs(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  {selectedPlan.osOptions.map((os) => (
                    <option key={os} value={os}>
                      {os}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Chu kỳ thanh toán
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {CYCLES.map((cycle) => {
                    const { discountRate } = getVpsCycleMultiplier(cycle.months);
                    const price = Math.round(
                      selectedPlan.monthlyPrice * cycle.months * (1 - discountRate)
                    );
                    const active = selectedMonths === cycle.months;
                    return (
                      <button
                        key={cycle.months}
                        type="button"
                        onClick={() => setSelectedMonths(cycle.months)}
                        className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-[#1F2D3D] bg-slate-50 ring-1 ring-[#1F2D3D]'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="text-xs font-semibold text-slate-900">
                            {cycle.label}
                          </span>
                          {cycle.badge && (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                              {cycle.badge}
                            </span>
                          )}
                        </div>
                        <span className="mt-1 text-sm font-extrabold text-slate-900">
                          {formatVnd(price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={confirmOrder}
                className="rounded-xl bg-[#1F2D3D] px-5 py-2 text-xs font-semibold text-white hover:bg-[#111827]"
              >
                Thêm vào giỏ & Thanh toán
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
