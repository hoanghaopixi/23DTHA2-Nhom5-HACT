// Tiện ích dùng chung cho luồng Đơn hàng đa kênh, Thanh toán & Nhập đơn (Sprint 5)

export const ORDER_CHANNELS = [
  { value: 'WEBSITE', label: 'Website' },
  { value: 'TAI_CUA_HANG', label: 'Tại cửa hàng' },
  { value: 'FACEBOOK', label: 'Facebook' },
  { value: 'ZALO', label: 'Zalo' },
  { value: 'SHOPEE', label: 'Shopee' },
  { value: 'TIKTOK', label: 'TikTok' },
];

export const ORDER_STATUS_OPTIONS = [
  { value: 'CHO_XAC_NHAN', label: 'Chờ xác nhận' },
  { value: 'DA_XAC_NHAN', label: 'Đã xác nhận' },
  { value: 'DANG_GIAO', label: 'Đang giao' },
  { value: 'GIAO_THANH_CONG', label: 'Giao thành công' },
  { value: 'DA_HUY', label: 'Đã hủy' },
];

export const PAYMENT_STATUS_OPTIONS = [
  { value: 'CHUA_THANH_TOAN', label: 'Chưa thanh toán' },
  { value: 'DA_THANH_TOAN', label: 'Đã thanh toán' },
  { value: 'THAT_BAI', label: 'Thất bại' },
];

export const PAYMENT_METHODS = [
  {
    value: 'SANDBOX_CHUYEN_KHOAN',
    label: 'Chuyển khoản ngân hàng (Sandbox)',
    description: 'Cổng thanh toán chuyển khoản thử nghiệm QR / Napas Sandbox.',
  },
  {
    value: 'SANDBOX_THE',
    label: 'Thẻ nội địa / quốc tế (Sandbox)',
    description: 'Thanh toán thẻ ATM / Visa / Mastercard qua môi trường thử nghiệm.',
  },
  {
    value: 'COD',
    label: 'Thanh toán khi nhận hàng (COD)',
    description: 'Thanh toán tiền mặt trực tiếp cho đơn vị giao hàng khi nhận kiện hàng.',
  },
];

export const VN_PHONE_REGEX = /^(0|\+84)[0-9]{9,10}$/;

export function getPaymentMethodLabel(code) {
  const found = PAYMENT_METHODS.find((m) => m.value === code);
  return found ? found.label : code || 'Chưa xác định';
}

export function getOrderStatusStyle(statusLabel) {
  switch (statusLabel) {
    case 'Giao thành công':
    case 'GIAO_THANH_CONG':
      return { backgroundColor: '#eef6ef', color: '#1b5e20' };
    case 'Đang giao':
    case 'DANG_GIAO':
      return { backgroundColor: '#eef4ff', color: '#1d4ed8' };
    case 'Đã xác nhận':
    case 'DA_XAC_NHAN':
      return { backgroundColor: '#f3f0ff', color: '#5b21b6' };
    case 'Đã hủy':
    case 'DA_HUY':
      return { backgroundColor: 'var(--color-selected)', color: 'var(--color-primary)' };
    case 'Chờ xác nhận':
    case 'CHO_XAC_NHAN':
    default:
      return { backgroundColor: '#fff8e1', color: '#8d6e00' };
  }
}

export function getPaymentStatusStyle(statusLabel) {
  switch (statusLabel) {
    case 'Đã thanh toán':
    case 'DA_THANH_TOAN':
    case 'THANH_CONG':
      return { backgroundColor: '#eef6ef', color: '#1b5e20' };
    case 'Thất bại':
    case 'THAT_BAI':
      return { backgroundColor: 'var(--color-selected)', color: 'var(--color-primary)' };
    case 'Chưa thanh toán':
    case 'CHUA_THANH_TOAN':
    case 'CHO_XU_LY':
    default:
      return { backgroundColor: '#fff8e1', color: '#8d6e00' };
  }
}

export function normalizeChannelEnum(raw) {
  if (!raw) return '';
  const cleaned = String(raw).trim().toUpperCase();
  const map = {
    WEBSITE: 'WEBSITE',
    WEB: 'WEBSITE',
    TAI_CUA_HANG: 'TAI_CUA_HANG',
    'TẠI CỬA HÀNG': 'TAI_CUA_HANG',
    'CUA HANG': 'TAI_CUA_HANG',
    POS: 'TAI_CUA_HANG',
    FACEBOOK: 'FACEBOOK',
    FB: 'FACEBOOK',
    ZALO: 'ZALO',
    SHOPEE: 'SHOPEE',
    TIKTOK: 'TIKTOK',
  };
  return map[cleaned] || '';
}

export function getChannelLabel(raw) {
  const found = ORDER_CHANNELS.find((c) => c.value === raw || c.label === raw);
  return found ? found.label : raw || 'Website';
}

// HN5-1252: 404 kèm thông báo nghiệp vụ (VD: mã giảm giá không tồn tại) không phải là thiếu endpoint
export function isMissingEndpointError(err) {
  return Boolean(
    err &&
      ((err.status === 404 && !err.hasServerMessage) ||
        err.status === 405 ||
        err.status === 501)
  );
}

export function formatMissingEndpointNotice(endpointLabel, err) {
  if (isMissingEndpointError(err)) {
    return `Backend chưa cài đặt endpoint ${endpointLabel} (HTTP ${err.status}). Frontend đã sẵn sàng kết nối khi Backend hoàn thiện API này.`;
  }
  return err?.message || 'Có lỗi xảy ra khi kết nối máy chủ.';
}

// Parse CSV hỗ trợ dấu ngoặc kép cơ bản
export function parseCsvRows(csvText) {
  const lines = String(csvText || '')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim());

  if (lines.length === 0) return { headers: [], rows: [] };

  // HN5-1261: Nhận diện dấu phân cách giống Backend (phẩy, tab, chấm phẩy)
  const countOf = (ch) => lines[0].split(ch).length - 1;
  const delimiter = [',', '\t', ';'].reduce((best, ch) =>
    countOf(ch) > countOf(best) ? ch : best
  );

  const parseLine = (line) => {
    const cells = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  };

  const rawHeaders = parseLine(lines[0]).map((h) =>
    h.toLowerCase().replace(/[\s_-]+/g, '')
  );

  const HEADER_ALIASES = {
    madonngoai: 'madonngoai',
    nguonban: 'nguonban',
    kenhban: 'nguonban',
    tenkhachhang: 'tenkhachhang',
    khachhang: 'tenkhachhang',
    sodienthoai: 'sodienthoai',
    sdt: 'sodienthoai',
    diachigiaohang: 'diachigiaohang',
    diachi: 'diachigiaohang',
    masku: 'masku',
    sku: 'masku',
    soluong: 'soluong',
    sl: 'soluong',
    trangthaithanhtoan: 'trangthaithanhtoan',
    thanhtoan: 'trangthaithanhtoan',
    ghichu: 'ghichu',
  };

  const headers = rawHeaders.map((h) => HEADER_ALIASES[h] || h);

  const rows = lines.slice(1).map((line, idx) => {
    const cells = parseLine(line);
    const obj = { rowNumber: idx + 2 };
    headers.forEach((key, colIdx) => {
      obj[key] = cells[colIdx] ?? '';
    });
    return obj;
  });

  return { headers, rows };
}

export const IMPORT_RESULT_STORAGE_KEY = 'hact_last_order_import_result';

export function saveImportResult(result) {
  try {
    sessionStorage.setItem(IMPORT_RESULT_STORAGE_KEY, JSON.stringify(result));
  } catch {
    // ignore storage quota errors
  }
}

export function loadImportResult() {
  try {
    const raw = sessionStorage.getItem(IMPORT_RESULT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const CSV_TEMPLATE_HEADER =
  'madonngoai,nguonban,tenkhachhang,sodienthoai,diachigiaohang,masku,soluong,trangthaithanhtoan,ghichu';
