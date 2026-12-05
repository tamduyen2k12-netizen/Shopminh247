'use client';

import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Code2,
  Cpu,
  Headphones,
  MessageSquareCode,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { BannerSlide } from '@/lib/types';

const HIGHLIGHT_ICONS = [Code2, Sparkles, MessageSquareCode, ShieldCheck, Zap];

export function HeroBannerCarousel({ banners }: { banners: BannerSlide[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const safeBanners = banners.length > 0 ? banners : [];
  const current = safeBanners[activeIndex % Math.max(1, safeBanners.length)];

  useEffect(() => {
    if (safeBanners.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % safeBanners.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [safeBanners.length]);

  if (!current) return null;

  const themeGradient =
    current.theme === 'antigravity'
      ? 'from-[#0A0F1E] via-[#0F172A] to-[#111827]'
      : current.theme === 'vps'
        ? 'from-[#091521] via-[#0D1E31] to-[#0B1320]'
        : 'from-[#050810] via-[#0B1222] to-[#090B14]';

  const titleGradient =
    current.theme === 'antigravity'
      ? 'from-sky-300 via-emerald-300 to-amber-300'
      : current.theme === 'vps'
        ? 'from-cyan-300 via-blue-400 to-indigo-300'
        : 'from-cyan-300 via-emerald-300 to-violet-400';

  return (
    <div className="space-y-3.5">
      {/* Main Futuristic Promo Banner */}
      <div
        className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${themeGradient} p-5 sm:p-6 text-white shadow-sm border border-slate-800/80 min-h-[224px] flex flex-col justify-between`}
      >
        {/* Decorative Glows */}
        <div
          className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-cyan-500/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-12 -bottom-16 h-56 w-56 rounded-full bg-violet-500/20 blur-3xl"
          aria-hidden="true"
        />

        {current.imageUrl ? (
          <img
            src={current.imageUrl}
            alt={current.title}
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
        ) : null}

        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-[155px_1fr] gap-5 items-center">
          {/* Left Emblem Showcase */}
          <div className="hidden sm:flex flex-col items-center justify-center">
            <div className="relative flex h-32 w-32 items-center justify-center rounded-2xl border border-cyan-400/35 bg-slate-950/80 shadow-[0_0_32px_rgba(34,211,238,0.2)]">
              {current.theme === 'vps' ? (
                <Cpu className="h-16 w-16 text-cyan-300" strokeWidth={1.6} />
              ) : current.theme === 'antigravity' ? (
                <svg className="h-20 w-20" viewBox="0 0 120 120" fill="none">
                  <defs>
                    <linearGradient id="bnrAg" x1="20" y1="100" x2="100" y2="20" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#38BDF8" />
                      <stop offset="0.5" stopColor="#34D399" />
                      <stop offset="1" stopColor="#FBBF24" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M24 96C35 55 48 22 60 22C72 22 85 55 96 96C84 87 72 82 60 82C48 82 36 87 24 96Z"
                    stroke="url(#bnrAg)"
                    strokeWidth="10"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                <svg className="h-20 w-20" viewBox="0 0 100 100" fill="none">
                  <polygon points="50,12 86,32 50,52 14,32" fill="#E2E8F0" />
                  <polygon points="14,32 50,52 50,88 14,68" fill="#475569" />
                  <polygon points="86,32 50,52 50,88 86,68" fill="#94A3B8" />
                  <polygon points="50,52 86,32 50,12" fill="#F8FAFC" />
                </svg>
              )}
              <span className="absolute -bottom-2.5 rounded-full border border-cyan-400/40 bg-[#0B1222] px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-cyan-300">
                SHOPMINH247
              </span>
            </div>
          </div>

          {/* Right Title + Highlights */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-emerald-300">
                  {current.badge}
                </span>
                <span className="text-xs text-slate-400">Giao tự động 24/7</span>
              </div>
              {safeBanners.length > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Banner trước"
                    onClick={() =>
                      setActiveIndex((prev) => (prev - 1 + safeBanners.length) % safeBanners.length)
                    }
                    className="rounded-lg border border-white/15 bg-white/5 p-1 text-slate-300 hover:bg-white/15 hover:text-white transition"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Banner tiếp theo"
                    onClick={() => setActiveIndex((prev) => (prev + 1) % safeBanners.length)}
                    className="rounded-lg border border-white/15 bg-white/5 p-1 text-slate-300 hover:bg-white/15 hover:text-white transition"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <div>
              <h2
                className={`bg-gradient-to-r ${titleGradient} bg-clip-text text-2xl sm:text-3xl font-extrabold tracking-tight text-transparent`}
              >
                {current.title}
              </h2>
              <p className="mt-1 text-xs sm:text-[13px] font-medium tracking-wide text-slate-300">
                {current.subtitle}
              </p>
            </div>

            {/* 5 Mini Feature Icons inside Banner */}
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-1">
              {current.highlights.slice(0, 5).map((label, idx) => {
                const Icon = HIGHLIGHT_ICONS[idx % HIGHLIGHT_ICONS.length];
                return (
                  <div
                    key={`${current.id}-hl-${idx}`}
                    className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2 py-2 text-center"
                  >
                    <Icon className="h-4 w-4 text-cyan-300" />
                    <span className="text-[10.5px] leading-tight text-slate-200 line-clamp-2">
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom CTA + Dots */}
        <div className="relative z-10 mt-4 flex items-center justify-between border-t border-white/10 pt-3">
          <a
            href={current.ctaLink || '#san-pham-hot'}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition"
          >
            {current.ctaText}
            <ChevronRight className="h-3.5 w-3.5" />
          </a>

          {safeBanners.length > 1 && (
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Chọn banner">
              {safeBanners.map((b, idx) => (
                <button
                  key={b.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIndex}
                  aria-label={`Banner ${idx + 1}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === activeIndex ? 'w-5 bg-cyan-300' : 'w-1.5 bg-white/30 hover:bg-white/50'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 2x2 Feature Trust Cards right below Banner (matching screenshot) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <Zap className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-slate-900">Thanh toán tự động</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Quét mã VietQR 24/7, xác nhận đơn trong vài giây
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-slate-900">Bảo hành uy tín</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Hỗ trợ 1 đổi 1 minh bạch suốt thời gian sử dụng
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-slate-900">Kích hoạt tức thì</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Nhận tài khoản / API key trực tiếp ngay sau thanh toán
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <Headphones className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-slate-900">Hỗ trợ tận tâm</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Đội ngũ kỹ thuật Shopminh247 đồng hành Zalo & Telegram
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
