// HN5-1162: Kết nối React Frontend với Spring Boot REST API (chỉ Backend truy cập MySQL)

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081/api';

async function request(path, options = {}) {
  const token = localStorage.getItem('hact_token');
  let res;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Không thể kết nối. Vui lòng kiểm tra kết nối và thử lại.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error((res.status < 500 || res.status === 503) && data.message ? data.message : 'Chưa thể thực hiện yêu cầu. Vui lòng thử lại sau.');
    err.status = res.status;
    err.hasServerMessage = Boolean(data.message);
    throw err;
  }
  return data;
}

// HN5-1247: Khách vãng lai giữ mã tra cứu của đơn vừa đặt trong phiên trình duyệt để xem / thanh toán lại đơn đó
const GUEST_ORDER_STORAGE_KEY = 'hact_guest_order_tokens';

function loadGuestOrderTokens() {
  try {
    return JSON.parse(sessionStorage.getItem(GUEST_ORDER_STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

export function saveGuestOrderToken(maDon, maTraCuu) {
  if (!maDon || !maTraCuu) return;
  try {
    sessionStorage.setItem(
      GUEST_ORDER_STORAGE_KEY,
      JSON.stringify({ ...loadGuestOrderTokens(), [maDon.toUpperCase()]: maTraCuu })
    );
  } catch {
    // ignore storage quota errors
  }
}

function guestOrderHeaders(maDon) {
  const token = loadGuestOrderTokens()[String(maDon || '').trim().toUpperCase()];
  return token ? { 'X-Ma-Tra-Cuu': token } : {};
}

// ===== Sprint 3: Auth, Hồ sơ & Quản lý tài khoản (YC01) =====
export function apiRegister(payload) {
  return request('/auth/dang-ky', { method: 'POST', body: JSON.stringify(payload) });
}

export function apiLogin(payload) {
  return request('/auth/dang-nhap', { method: 'POST', body: JSON.stringify(payload) });
}

export function apiLogout() {
  return request('/auth/dang-xuat', { method: 'POST' });
}

export function apiCheckPermissions() {
  return request('/auth/kiem-tra-quyen');
}

export function apiForgotPassword(email) {
  return request('/auth/quen-mat-khau', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export function apiResetPassword(token, matKhauMoi) {
  return request('/auth/dat-lai-mat-khau', {
    method: 'POST',
    body: JSON.stringify({ token, matKhauMoi }),
  });
}

export function apiGetProfile() {
  return request('/ho-so');
}

export function apiUpdateProfile(payload) {
  return request('/ho-so', { method: 'PUT', body: JSON.stringify(payload) });
}

export function apiAdminGetAccounts() {
  return request('/quan-tri/tai-khoan');
}

export function apiAdminCreateAccount(payload) {
  return request('/quan-tri/tai-khoan', { method: 'POST', body: JSON.stringify(payload) });
}

export function apiAdminUpdateAccountStatus(id, trangthai) {
  return request(`/quan-tri/tai-khoan/${id}/trang-thai`, {
    method: 'PATCH',
    body: JSON.stringify({ trangthai }),
  });
}

export function apiAdminUpdateAccountRole(id, vaitro) {
  return request(`/quan-tri/tai-khoan/${id}/vai-tro`, {
    method: 'PATCH',
    body: JSON.stringify({ vaitro }),
  });
}

// ===== Yêu thích (YC09) =====
export function apiGetFavorites() {
  return request('/yeu-thich');
}

export function apiToggleFavorite(maMau) {
  return request(`/yeu-thich/${encodeURIComponent(maMau)}`, { method: 'POST' });
}

// ===== Khuyến mãi & Áp mã (YC06) =====
export function apiGetPromotions() {
  return request('/khuyen-mai');
}

export function apiApplyVoucher(magiamgia, tamtinh) {
  return request('/khuyen-mai/ap-dung', {
    method: 'POST',
    body: JSON.stringify({ magiamgia, tamtinh }),
  });
}

export function apiAdminCreatePromotion(payload) {
  return request('/khuyen-mai', { method: 'POST', body: JSON.stringify(payload) });
}

export function apiAdminTogglePromotion(id, trangthai) {
  return request(`/khuyen-mai/${id}/trang-thai`, {
    method: 'PATCH',
    body: JSON.stringify({ trangthai }),
  });
}

// ===== Giỏ hàng (YC03 - Sprint 5) =====
export function apiGetCart() {
  return request('/gio-hang');
}

// HN5-1057 & HN5-1130: Thêm sản phẩm vào giỏ hàng qua API
export function apiAddToCart(payload) {
  return request('/gio-hang', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// HN5-1056: Cập nhật số lượng sản phẩm trong giỏ hàng
export function apiUpdateCartItem(mabientheOrSku, soluong) {
  return request(`/gio-hang/${encodeURIComponent(mabientheOrSku)}`, {
    method: 'PATCH',
    body: JSON.stringify({ soluong }),
  });
}

// HN5-1059: Xóa sản phẩm khỏi giỏ hàng
export function apiRemoveCartItem(mabientheOrSku) {
  return request(`/gio-hang/${encodeURIComponent(mabientheOrSku)}`, {
    method: 'DELETE',
  });
}

export function apiClearCart() {
  return request('/gio-hang', { method: 'DELETE' });
}

// ===== Đặt hàng, Thanh toán Sandbox & Quản lý Đơn hàng đa kênh (YC03, YC04, YC05) =====
export function apiPlaceOrder(payload) {
  return request('/don-hang', { method: 'POST', body: JSON.stringify(payload) });
}

// HN5-1175 & HN5-1075: Thanh toán Sandbox & tra cứu giao dịch theo mã đơn
export function apiSandboxPayment(payload) {
  return request('/thanh-toan/sandbox', {
    method: 'POST',
    headers: guestOrderHeaders(payload.madon),
    body: JSON.stringify(payload),
  });
}

export function apiGetOrderPayment(maDon) {
  return request(`/thanh-toan/${encodeURIComponent(maDon)}`, {
    headers: guestOrderHeaders(maDon),
  });
}

// HN5-1193 & HN5-1081: Lịch sử mua hàng cá nhân & thông báo trạng thái đơn
export function apiGetMyOrderHistory() {
  return request('/don-hang/lich-su');
}

export function apiGetOrderNotifications(maDon) {
  return request(`/don-hang/${encodeURIComponent(maDon)}/thong-bao`);
}

// HN5-1077: Tìm kiếm đơn hàng đa kênh theo nhiều tiêu chí
export function apiSearchAdminOrders(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      qs.set(k, String(v).trim());
    }
  });
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return request(`/quan-tri/don-hang${suffix}`);
}

export function apiAdminCreateOrder(payload) {
  return request('/quan-tri/don-hang', { method: 'POST', body: JSON.stringify(payload) });
}

export function apiAdminImportCsvOrders(csv) {
  return request('/quan-tri/don-hang/nhap-csv', {
    method: 'POST',
    body: JSON.stringify({ csv }),
  });
}

export function apiAdminUpdateOrderStatus(maDon, trangthaidon, ghichu) {
  const body = { trangthaidon };
  if (ghichu && String(ghichu).trim()) {
    body.ghichu = String(ghichu).trim();
  }
  return request(`/quan-tri/don-hang/${encodeURIComponent(maDon)}/trang-thai`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

// ===== Quản trị Danh mục & Sản phẩm & Tồn kho =====
export function apiAdminCreateCategory(payload) {
  return request('/quan-tri/danh-muc', { method: 'POST', body: JSON.stringify(payload) });
}

export function apiAdminUpdateCategory(id, payload) {
  return request(`/quan-tri/danh-muc/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
}

export function apiAdminDeleteCategory(id) {
  return request(`/quan-tri/danh-muc/${id}`, { method: 'DELETE' });
}

export function apiAdminCreateProduct(payload) {
  return request('/quan-tri/san-pham', { method: 'POST', body: JSON.stringify(payload) });
}

export function apiAdminUpdateProduct(maMau, payload) {
  return request(`/quan-tri/san-pham/${encodeURIComponent(maMau)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function apiAdminDeleteProduct(maMau) {
  return request(`/quan-tri/san-pham/${encodeURIComponent(maMau)}`, { method: 'DELETE' });
}

export function apiAdminGetInventory() {
  return request('/quan-tri/ton-kho');
}

export function apiAdminAdjustStock(mabienthe, thayDoi, ghichu) {
  return request(`/quan-tri/ton-kho/${mabienthe}`, {
    method: 'PATCH',
    body: JSON.stringify({ thayDoi, ghichu }),
  });
}

// ===== Khách hàng, Chatbot, Hội thoại & Cấu hình (HN5-1088, HN5-1089, HN5-1092, HN5-1093) =====
const CHAT_SESSION_STORAGE_KEY = 'hact_chat_session_id';

export function getChatSessionId() {
  try {
    let sid = localStorage.getItem(CHAT_SESSION_STORAGE_KEY);
    if (!sid) {
      sid =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `cs-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(CHAT_SESSION_STORAGE_KEY, sid);
    }
    return sid;
  } catch {
    return 'cs-browser';
  }
}

function findMatchingGuestOrderHeader(textOrCode) {
  const m = String(textOrCode || '').match(/\b(HACT-\d{3,10})\b/i);
  if (m) return guestOrderHeaders(m[1]);
  const all = loadGuestOrderTokens();
  const keys = Object.keys(all);
  if (keys.length === 1) {
    return { 'X-Ma-Tra-Cuu': all[keys[0]] };
  }
  return {};
}

export function apiAdminGetCustomers() {
  return request('/quan-tri/khach-hang');
}

export function apiChatbotStatus() {
  return request('/chatbot/trang-thai');
}

export function apiChatbotAsk(noidung, mahoithoai, extra = {}) {
  return request('/chatbot/hoi', {
    method: 'POST',
    headers: {
      'X-Chat-Session': getChatSessionId(),
      ...findMatchingGuestOrderHeader(noidung),
    },
    body: JSON.stringify({
      noidung,
      mahoithoai: mahoithoai ?? null,
      ...extra,
    }),
  });
}

export function apiChatbotGetConversation(mahoithoai) {
  return request(`/chatbot/hoi-thoai/${encodeURIComponent(mahoithoai)}`, {
    headers: {
      'X-Chat-Session': getChatSessionId(),
    },
  });
}

export function apiChatbotQuickProductStock(maMauOrSku) {
  return request(`/chatbot/san-pham/${encodeURIComponent(maMauOrSku)}`);
}

export function apiChatbotLookupOrder(payload = {}) {
  return request('/chatbot/tra-cuu-don', {
    method: 'POST',
    headers: {
      'X-Chat-Session': getChatSessionId(),
      ...findMatchingGuestOrderHeader(payload.maDon || payload.madon),
    },
    body: JSON.stringify(payload),
  });
}

export function apiChatbotHandoff(mahoithoai, extra = {}) {
  return request('/chatbot/chuyen-nhan-vien', {
    method: 'POST',
    headers: {
      'X-Chat-Session': getChatSessionId(),
    },
    body: JSON.stringify({
      mahoithoai: mahoithoai ?? null,
      ...extra,
    }),
  });
}

export function apiAdminGetConversations(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      qs.set(k, String(v).trim());
    }
  });
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return request(`/quan-tri/hoi-thoai${suffix}`);
}

export function apiAdminClaimConversation(id) {
  return request(`/quan-tri/hoi-thoai/${id}/tiep-nhan`, { method: 'POST' });
}

export function apiAdminReplyConversation(id, noidung) {
  return request(`/quan-tri/hoi-thoai/${id}/tra-loi`, {
    method: 'POST',
    body: JSON.stringify({ noidung }),
  });
}

export function apiAdminUpdateConversationStatus(id, trangthai) {
  return request(`/quan-tri/hoi-thoai/${id}/trang-thai`, {
    method: 'PATCH',
    body: JSON.stringify({ trangthai }),
  });
}

export function apiAdminToggleChatbotStatus(dangBat, thongBaoTamDung) {
  const body = { dangBat: Boolean(dangBat) };
  if (thongBaoTamDung && String(thongBaoTamDung).trim()) {
    body.thongBaoTamDung = String(thongBaoTamDung).trim();
  }
  return request('/quan-tri/chatbot/trang-thai', {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export function apiAdminGetConfigs() {
  return request('/quan-tri/cau-hinh');
}

export function apiAdminUpdateConfigs(payload) {
  return request('/quan-tri/cau-hinh', { method: 'PUT', body: JSON.stringify(payload) });
}

export function apiGetApiCatalog() {
  return request('/tai-lieu');
}

export function fetchHealth() {
  return request('/health');
}

export function fetchCategories() {
  return request('/danh-muc');
}

export function fetchProducts() {
  return request('/san-pham');
}

export function fetchProductByCode(maMau) {
  return request(`/san-pham/${encodeURIComponent(maMau)}`);
}

export function fetchOrders() {
  return request('/don-hang');
}

export function fetchOrderByCode(maDon) {
  return request(`/don-hang/${encodeURIComponent(maDon)}`, {
    headers: guestOrderHeaders(maDon),
  });
}

// Chuẩn hóa dữ liệu SanPham từ MySQL/Spring Boot sang cấu trúc hiển thị UI
export function mapApiProductToUi(sp) {
  const colorImages = {};
  const variants = (sp.danhsachbienthe || []).map((bt) => {
    const img = bt.hinhanh || sp.anhdaidien || '/images/ao-somi-poplin-trang.png';
    if (!colorImages[bt.mausac]) {
      colorImages[bt.mausac] = img;
    }
    return {
      id: bt.mabienthe,
      sku: bt.masku,
      color: bt.mausac,
      size: bt.kichco,
      price: Number(bt.giaban || 0),
      stock: Number(bt.soluongton || 0),
      status:
        bt.trangthai === 'HET_HANG' || Number(bt.soluongton || 0) <= 0
          ? 'Hết hàng'
          : bt.trangthai === 'NGUNG_BAN'
          ? 'Ngừng bán'
          : 'Đang bán',
      image: img,
    };
  });

  return {
    id: sp.mamau,
    dbId: sp.masanpham,
    name: sp.tensanpham,
    categoryId: sp.danhmuc?.duongdan || 'ao-so-mi',
    categoryName: sp.danhmuc?.tendanhmuc || 'Áo sơ mi',
    status: sp.trangthai === 'NGUNG_BAN' ? 'Ngừng bán' : 'Đang bán',
    featured: Boolean(sp.noibat),
    material: sp.chatlieu || '',
    description: sp.mota || '',
    sizeGuide: sp.bangsize || '',
    image: sp.anhdaidien || '/images/ao-somi-poplin-trang.png',
    colorImages,
    variants,
  };
}

const CHANNEL_MAP = {
  WEBSITE: 'Website',
  TAI_CUA_HANG: 'Tại cửa hàng',
  FACEBOOK: 'Facebook',
  ZALO: 'Zalo',
  SHOPEE: 'Shopee',
  TIKTOK: 'TikTok',
};

const ORDER_STATUS_MAP = {
  CHO_XAC_NHAN: 'Chờ xác nhận',
  DA_XAC_NHAN: 'Đã xác nhận',
  DANG_GIAO: 'Đang giao',
  GIAO_THANH_CONG: 'Giao thành công',
  DA_HUY: 'Đã hủy',
};

const PAY_STATUS_MAP = {
  DA_THANH_TOAN: 'Đã thanh toán',
  CHUA_THANH_TOAN: 'Chưa thanh toán',
  THAT_BAI: 'Thất bại',
};

const SOURCE_METHOD_MAP = {
  WEBSITE: 'Website',
  NHAP_TAY: 'Nhập tay',
  EXCEL_CSV: 'Nhập tệp CSV',
};

export function mapApiOrderToUi(dh) {
  const dt = dh.ngaydat ? new Date(dh.ngaydat) : null;
  const isValidDate = dt && !Number.isNaN(dt.getTime());
  const dd = isValidDate ? String(dt.getDate()).padStart(2, '0') : '--';
  const mm = isValidDate ? String(dt.getMonth() + 1).padStart(2, '0') : '--';
  const yyyy = isValidDate ? dt.getFullYear() : '----';
  const hh = isValidDate ? String(dt.getHours()).padStart(2, '0') : '--';
  const min = isValidDate ? String(dt.getMinutes()).padStart(2, '0') : '--';
  const statusLabel = ORDER_STATUS_MAP[dh.trangthaidon] || dh.trangthaidon;
  const isCancelled = dh.trangthaidon === 'DA_HUY';

  const timeline = isCancelled
    ? [
        {
          label: 'Đã tiếp nhận',
          adminLabel: 'Chờ xác nhận',
          time: isValidDate ? `${hh}:${min} · ${dd}/${mm}/${yyyy}` : null,
          done: true,
        },
        {
          label: 'Đã hủy',
          adminLabel: 'Đã hủy',
          time: null,
          done: true,
          cancelled: true,
        },
      ]
    : [
        {
          label: 'Đã tiếp nhận',
          adminLabel: 'Chờ xác nhận',
          time: isValidDate ? `${hh}:${min} · ${dd}/${mm}/${yyyy}` : null,
          done: true,
        },
        {
          label: 'Đã xác nhận',
          adminLabel: 'Đã xác nhận',
          time: null,
          done: ['DA_XAC_NHAN', 'DANG_GIAO', 'GIAO_THANH_CONG'].includes(dh.trangthaidon),
        },
        {
          label: 'Đang giao',
          adminLabel: 'Đang giao',
          time: null,
          done: ['DANG_GIAO', 'GIAO_THANH_CONG'].includes(dh.trangthaidon),
        },
        {
          label: 'Giao thành công',
          adminLabel: 'Giao thành công',
          time: null,
          done: dh.trangthaidon === 'GIAO_THANH_CONG',
        },
      ];

  return {
    id: dh.madonhang,
    userId: dh.manguoidung ?? null,
    code: dh.madon,
    externalCode: dh.madonngoai || '',
    date: `${dd}/${mm}/${yyyy}`,
    isoDate: isValidDate ? `${yyyy}-${mm}-${dd}` : '',
    time: `${hh}:${min}`,
    shortTime: `${dd}/${mm} · ${hh}:${min}`,
    ngaydatRaw: dh.ngaydat || '',
    customerName: dh.tenkhachhang || '',
    phone: dh.sodienthoai || '',
    channel: CHANNEL_MAP[dh.nguonban] || dh.nguonban || 'Website',
    rawChannel: dh.nguonban || 'WEBSITE',
    sourceMethod: SOURCE_METHOD_MAP[dh.cachghinhan] || dh.cachghinhan || 'Website',
    rawSourceMethod: dh.cachghinhan || 'WEBSITE',
    address: dh.diachigiaohang || '',
    note: dh.ghichu || '',
    stockRestored: Boolean(dh.dahoanton),
    status: statusLabel,
    rawStatus: dh.trangthaidon || 'CHO_XAC_NHAN',
    paymentStatus: PAY_STATUS_MAP[dh.trangthaithanhtoan] || dh.trangthaithanhtoan || 'Chưa thanh toán',
    rawPaymentStatus: dh.trangthaithanhtoan || 'CHUA_THANH_TOAN',
    subtotal: Number(dh.tamtinh || 0),
    voucherCode: dh.magiamgia || (Number(dh.tiengiam || 0) > 0 ? 'Khuyến mãi' : null),
    discount: Number(dh.tiengiam || 0),
    total: Number(dh.tongtien || 0),
    items: (dh.chitiet || []).map((ct) => ({
      variantId: ct.mabienthe ?? null,
      productId: ct.masku?.split('-')[0] || '',
      name: ct.tensanpham,
      sku: ct.masku,
      color: ct.mausac,
      size: ct.kichco,
      quantity: Number(ct.soluong || 0),
      unitPrice: Number(ct.dongia || 0),
      lineTotal: Number(ct.thanhtien ?? Number(ct.soluong || 0) * Number(ct.dongia || 0)),
      image:
        ct.hinhanh ||
        (ct.mausac === 'Hồng'
          ? '/images/ao-somi-poplin-hong.png'
          : '/images/ao-somi-poplin-trang.png'),
    })),
    timeline,
  };
}
