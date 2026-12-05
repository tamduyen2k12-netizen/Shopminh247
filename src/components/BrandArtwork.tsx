'use client';

import type { ProductArtworkKey } from '@/lib/types';

export function Shopminh247Logo({
  dark = false,
  size = 28,
}: {
  dark?: boolean;
  size?: number;
}) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg ${
        dark ? 'bg-white text-[#111827]' : 'bg-[#1E293B] text-white'
      }`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.65)}
        height={Math.round(size * 0.65)}
        viewBox="0 0 24 24"
        fill="none"
      >
        <path
          d="M12 2.5L20 7V17L12 21.5L4 17V7L12 2.5Z"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M8.5 14.5V9.5L12 12.8L15.5 9.5V14.5"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function CategoryMiniIcon({
  iconKey,
  size = 26,
}: {
  iconKey: ProductArtworkKey;
  size?: number;
}) {
  switch (iconKey) {
    case 'antigravity':
      return (
        <span
          className="inline-flex shrink-0 items-center justify-center rounded-md bg-[#0F131A]"
          style={{ width: size, height: size }}
        >
          <svg width={size * 0.68} height={size * 0.68} viewBox="0 0 32 32" fill="none">
            <defs>
              <linearGradient id="agMini" x1="4" y1="28" x2="28" y2="4" gradientUnits="userSpaceOnUse">
                <stop stopColor="#2563EB" />
                <stop offset="0.35" stopColor="#10B981" />
                <stop offset="0.7" stopColor="#F59E0B" />
                <stop offset="1" stopColor="#EF4444" />
              </linearGradient>
            </defs>
            <path
              d="M6 26C9 14 12.5 5 16 5C19.5 5 23 14 26 26C22 22.5 19.5 21 16 21C12.5 21 10 22.5 6 26Z"
              fill="url(#agMini)"
            />
          </svg>
        </span>
      );
    case 'cursor':
      return (
        <span
          className="inline-flex shrink-0 items-center justify-center rounded-md bg-[#0D1017]"
          style={{ width: size, height: size }}
        >
          <svg width={size * 0.68} height={size * 0.68} viewBox="0 0 32 32" fill="none">
            <polygon points="16,4 27,10.5 16,17 5,10.5" fill="#E2E8F0" />
            <polygon points="5,10.5 16,17 16,28 5,21.5" fill="#475569" />
            <polygon points="27,10.5 16,17 16,28 27,21.5" fill="#3B82F6" />
          </svg>
        </span>
      );
    case 'codex':
      return (
        <span
          className="inline-flex shrink-0 items-center justify-center rounded-md bg-[#EEF2FF]"
          style={{ width: size, height: size }}
        >
          <svg width={size * 0.7} height={size * 0.7} viewBox="0 0 32 32" fill="none">
            <circle cx="16" cy="16" r="12" fill="#5B7CFA" />
            <path
              d="M11 12L15 16L11 20M17 20H21"
              stroke="white"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      );
    case 'capcut':
      return (
        <span
          className="inline-flex shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white"
          style={{ width: size, height: size }}
        >
          <svg width={size * 0.72} height={size * 0.72} viewBox="0 0 32 32" fill="none">
            <path
              d="M6 10.5L26 21.5M26 10.5L6 21.5"
              stroke="#0F172A"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <rect
              x="5.5"
              y="9.5"
              width="14"
              height="13"
              rx="2.5"
              stroke="#0F172A"
              strokeWidth="2.4"
              fill="none"
            />
          </svg>
        </span>
      );
    case 'chatgpt':
      return (
        <span
          className="inline-flex shrink-0 items-center justify-center rounded-md bg-[#10A37F]/15 text-[#0E8A6B]"
          style={{ width: size, height: size }}
        >
          <svg width={size * 0.68} height={size * 0.68} viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2" />
            <path
              d="M12 6.5V17.5M7.2 9.2L16.8 14.8M16.8 9.2L7.2 14.8"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          </svg>
        </span>
      );
    case 'canva':
      return (
        <span
          className="inline-flex shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-[#00C4CC] to-[#7D2AE8] text-white font-bold text-xs"
          style={{ width: size, height: size }}
        >
          C
        </span>
      );
    default:
      return (
        <span
          className="inline-flex shrink-0 items-center justify-center rounded-md bg-slate-800 text-white font-bold text-xs"
          style={{ width: size, height: size }}
        >
          AI
        </span>
      );
  }
}

export function ProductArtwork({
  artworkKey,
  imageUrl,
  alt,
  outOfStock = false,
}: {
  artworkKey: ProductArtworkKey;
  imageUrl?: string;
  alt: string;
  outOfStock?: boolean;
}) {
  const filterClass = outOfStock ? 'grayscale opacity-75' : '';

  if (imageUrl) {
    return (
      <div className={`relative w-full aspect-square overflow-hidden bg-slate-100 ${filterClass}`}>
        <img
          src={imageUrl}
          alt={alt}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
    );
  }

  switch (artworkKey) {
    case 'antigravity':
      return (
        <div
          className={`relative flex w-full aspect-square items-center justify-center overflow-hidden bg-[#0E1117] ${filterClass}`}
          aria-label={alt}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(59,130,246,0.22),transparent_65%)]" />
          <svg
            className="relative h-[68%] w-[68%] transition-transform duration-300 group-hover:scale-105"
            viewBox="0 0 120 120"
            fill="none"
          >
            <defs>
              <linearGradient id="agHeroGrad" x1="18" y1="102" x2="102" y2="18" gradientUnits="userSpaceOnUse">
                <stop stopColor="#2563EB" />
                <stop offset="0.3" stopColor="#22C55E" />
                <stop offset="0.62" stopColor="#FACC15" />
                <stop offset="0.82" stopColor="#FB7185" />
                <stop offset="1" stopColor="#3B82F6" />
              </linearGradient>
              <linearGradient id="agInnerStar" x1="60" y1="36" x2="60" y2="80" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FDE047" />
                <stop offset="0.5" stopColor="#34D399" />
                <stop offset="1" stopColor="#38BDF8" />
              </linearGradient>
            </defs>
            <path
              d="M22 98C34 55 47 20 60 20C73 20 86 55 98 98C99.5 102 95 105 90 101C78 91 70 84 60 84C50 84 42 91 30 101C25 105 20.5 102 22 98Z"
              stroke="url(#agHeroGrad)"
              strokeWidth="12"
              strokeLinejoin="round"
              fill="rgba(15,23,42,0.75)"
            />
            <path
              d="M60 36C62 50 67 55 81 57C67 59 62 64 60 78C58 64 53 59 39 57C53 55 58 50 60 36Z"
              fill="url(#agInnerStar)"
            />
          </svg>
        </div>
      );

    case 'capcut':
      return (
        <div
          className={`relative flex w-full aspect-square items-center justify-center overflow-hidden bg-white ${filterClass}`}
          aria-label={alt}
        >
          <svg
            className="h-[74%] w-[78%] transition-transform duration-300 group-hover:scale-105"
            viewBox="0 0 140 120"
            fill="none"
          >
            <path
              d="M20 34C20 26.268 26.268 20 34 20H78C85.732 20 92 26.268 92 34V39"
              stroke="#0B0F17"
              strokeWidth="13"
              strokeLinecap="round"
            />
            <path
              d="M20 86C20 93.732 26.268 100 34 100H78C85.732 100 92 93.732 92 86V81"
              stroke="#0B0F17"
              strokeWidth="13"
              strokeLinecap="round"
            />
            <path
              d="M20 35L120 88"
              stroke="#0B0F17"
              strokeWidth="13"
              strokeLinecap="round"
            />
            <path
              d="M120 32L20 85"
              stroke="#0B0F17"
              strokeWidth="13"
              strokeLinecap="round"
            />
          </svg>
        </div>
      );

    case 'codex':
      return (
        <div
          className={`relative flex w-full aspect-square items-center justify-center overflow-hidden bg-white ${filterClass}`}
          aria-label={alt}
        >
          <svg
            className="h-[74%] w-[74%] transition-transform duration-300 group-hover:scale-105"
            viewBox="0 0 128 128"
            fill="none"
          >
            <defs>
              <linearGradient id="codexCloud" x1="20" y1="20" x2="108" y2="112" gradientUnits="userSpaceOnUse">
                <stop stopColor="#93A8FF" />
                <stop offset="0.55" stopColor="#637BF7" />
                <stop offset="1" stopColor="#4F46E5" />
              </linearGradient>
            </defs>
            <path
              d="M64 14C75 14 84 20 88 29C98 30 107 39 107 50C107 55 105 60 102 64C105 68 107 73 107 78C107 89 98 98 88 99C84 108 75 114 64 114C53 114 44 108 40 99C30 98 21 89 21 78C21 73 23 68 26 64C23 60 21 55 21 50C21 39 30 30 40 29C44 20 53 14 64 14Z"
              fill="url(#codexCloud)"
            />
            <path
              d="M44 48L59 63L44 78"
              stroke="white"
              strokeWidth="8.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M67 78H86"
              stroke="white"
              strokeWidth="8.5"
              strokeLinecap="round"
            />
          </svg>
        </div>
      );

    case 'cursor':
      return (
        <div
          className={`relative flex w-full aspect-square items-center justify-center overflow-hidden bg-[#07090F] ${filterClass}`}
          aria-label={alt}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_65%_50%,rgba(37,99,235,0.28),transparent_60%)]" />
          <svg
            className="relative h-[74%] w-[74%] transition-transform duration-300 group-hover:scale-105"
            viewBox="0 0 128 128"
            fill="none"
          >
            {/* Left half Cursor 3D hexagon cube */}
            <polygon points="62,22 22,45 62,68" fill="#475569" />
            <polygon points="22,45 22,87 62,108 62,68" fill="#1E293B" />
            <polygon points="62,22 22,45 48,59 62,48" fill="#E2E8F0" />
            <polygon points="34,53 62,68 38,84" fill="#F8FAFC" />

            {/* Right half electric blue energy ring + bolt */}
            <path
              d="M66 24A40 40 0 1 1 66 104"
              stroke="#2563EB"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray="10 6"
            />
            <path
              d="M68 29A35 35 0 1 1 68 99"
              stroke="#60A5FA"
              strokeWidth="2.5"
              opacity="0.7"
            />
            <path
              d="M84 22L56 70H74L60 108L98 56H79L84 22Z"
              fill="#0B1220"
              stroke="#3B82F6"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            <path
              d="M81 30L61 66H76L65 98L91 59H76L81 30Z"
              fill="#60A5FA"
              opacity="0.35"
            />
          </svg>
        </div>
      );

    case 'chatgpt':
      return (
        <div
          className={`relative flex w-full aspect-square items-center justify-center overflow-hidden bg-[#0B1F1A] ${filterClass}`}
          aria-label={alt}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(16,163,127,0.35),transparent_65%)]" />
          <svg
            className="relative h-[60%] w-[60%] text-[#10A37F] transition-transform duration-300 group-hover:scale-105"
            viewBox="0 0 100 100"
            fill="none"
          >
            <circle cx="50" cy="50" r="36" stroke="currentColor" strokeWidth="7" />
            <path
              d="M50 18V82M22.3 34L77.7 66M77.7 34L22.3 66"
              stroke="#34D399"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <circle cx="50" cy="50" r="11" fill="#0B1F1A" stroke="#6EE7B7" strokeWidth="4" />
          </svg>
        </div>
      );

    case 'canva':
      return (
        <div
          className={`relative flex w-full aspect-square items-center justify-center overflow-hidden bg-gradient-to-br from-[#00C4CC] via-[#3B82F6] to-[#7D2AE8] ${filterClass}`}
          aria-label={alt}
        >
          <span className="text-5xl font-extrabold tracking-tight text-white drop-shadow-sm transition-transform duration-300 group-hover:scale-105">
            Canva
          </span>
        </div>
      );

    default:
      return (
        <div
          className={`relative flex w-full aspect-square items-center justify-center overflow-hidden bg-slate-900 text-white ${filterClass}`}
          aria-label={alt}
        >
          <span className="text-2xl font-bold tracking-tight">Shopminh247</span>
        </div>
      );
  }
}
