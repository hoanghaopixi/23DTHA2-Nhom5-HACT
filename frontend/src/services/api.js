// HN5-1162: Kết nối React Frontend với Spring Boot REST API (chỉ Backend truy cập MySQL)

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });
  if (!res.ok) {
    throw new Error(`API lỗi ${res.status}: ${path}`);
  }
  return res.json();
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

export function mapApiOrderToUi(dh) {
  const dt = dh.ngaydat ? new Date(dh.ngaydat) : new Date('2026-12-18T14:35:00');
  const dd = String(dt.getDate()).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const yyyy = dt.getFullYear();
  const hh = String(dt.getHours()).padStart(2, '0');
  const min = String(dt.getMinutes()).padStart(2, '0');
  const statusLabel = ORDER_STATUS_MAP[dh.trangthaidon] || dh.trangthaidon;

  return {
    code: dh.madon,
    date: `${dd}/${mm}/${yyyy}`,
    time: `${hh}:${min}`,
    shortTime: `${dd}/${mm} · ${hh}:${min}`,
    customerName: dh.tenkhachhang,
    channel: CHANNEL_MAP[dh.nguonban] || dh.nguonban,
    sourceMethod: dh.cachghinhan === 'WEBSITE' ? 'Website' : 'Nhập tay',
    address: dh.diachigiaohang,
    status: statusLabel,
    paymentStatus: PAY_STATUS_MAP[dh.trangthaithanhtoan] || dh.trangthaithanhtoan,
    subtotal: Number(dh.tamtinh || 0),
    voucherCode: Number(dh.tiengiam || 0) > 0 ? 'HACT50' : null,
    discount: Number(dh.tiengiam || 0),
    total: Number(dh.tongtien || 0),
    items: (dh.chitiet || []).map((ct) => ({
      productId: ct.masku?.split('-')[0] || 'SM01',
      name: ct.tensanpham,
      sku: ct.masku,
      color: ct.mausac,
      size: ct.kichco,
      quantity: ct.soluong,
      unitPrice: Number(ct.dongia || 0),
      image:
        ct.mausac === 'Hồng'
          ? '/images/ao-somi-poplin-hong.png'
          : '/images/ao-somi-poplin-trang.png',
    })),
    timeline: [
      {
        label: 'Đã tiếp nhận',
        adminLabel: 'Chờ xác nhận',
        time: `${hh}:${min} · ${dd}/${mm}/${yyyy}`,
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
    ],
  };
}
