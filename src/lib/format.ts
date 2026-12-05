export function formatVnd(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toLocaleString('vi-VN')}₫`;
}

export function formatDailyPrice(monthlyPrice: number): string {
  const perDay = Math.round(monthlyPrice / 30);
  return `${perDay.toLocaleString('vi-VN')}₫ / ngày`;
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function buildVietQrUrl(params: {
  bankBin: string;
  accountNo: string;
  accountName: string;
  amount: number;
  transferContent: string;
}): string {
  const bin = encodeURIComponent(params.bankBin || '970422');
  const acc = encodeURIComponent(params.accountNo || '0987654321');
  const amt = Math.max(0, Math.round(params.amount));
  const addInfo = encodeURIComponent(params.transferContent);
  const accName = encodeURIComponent(params.accountName || 'SHOPMINH247');
  return `https://img.vietqr.io/image/${bin}-${acc}-compact2.png?amount=${amt}&addInfo=${addInfo}&accountName=${accName}`;
}
