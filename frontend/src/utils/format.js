// Hàm định dạng tiền tệ & tùy chọn bộ lọc UI (không chứa dữ liệu giả)

export const PRICE_RANGES = [
  { id: 'all', label: 'Tất cả mức giá' },
  { id: 'under-300', label: 'Dưới 300.000 ₫', min: 0, max: 299999 },
  { id: '300-550', label: '300.000 ₫ – 550.000 ₫', min: 300000, max: 550000 },
  { id: 'over-550', label: 'Trên 550.000 ₫', min: 550001, max: Infinity },
];

export const FILTER_COLORS = ['Trắng', 'Đen', 'Hồng', 'Than chì'];
export const FILTER_SIZES = ['S', 'M', 'L'];

export function formatVND(amount) {
  return `${Number(amount || 0).toLocaleString('vi-VN')} ₫`;
}

export function formatPriceRange(variants) {
  if (!variants || variants.length === 0) return formatVND(0);
  const prices = variants.map((v) => v.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  if (min === max) return formatVND(min);
  return `${min.toLocaleString('vi-VN')}–${max.toLocaleString('vi-VN')} ₫`;
}
