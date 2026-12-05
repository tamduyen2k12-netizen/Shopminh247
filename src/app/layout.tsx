import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Shopminh247 — Công cụ AI, Tài khoản Bản Quyền & VPS Cloud 24/7',
  description:
    'Shopminh247 cung cấp tài khoản AI hạt dẻ cho học sinh, sinh viên (Gemini, Cursor, Codex, ChatGPT, CapCut, Canva) & VPS Cloud NVMe kích hoạt trong vài phút.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="font-sans antialiased bg-[#F4F6F9] text-[#111827] selection:bg-[#1E293B] selection:text-white">
        {children}
      </body>
    </html>
  );
}
