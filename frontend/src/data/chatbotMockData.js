// ============================================================================
// DỮ LIỆU GIẢ LẬP FRONTEND (MOCK DATA) — HN5 SPRINT 6 (AI CHATBOT)
// Lưu ý: Dùng để minh họa & vận hành đầy đủ giao diện Frontend khi Backend
// chưa triển khai các endpoint /api/chatbot/* và /api/quan-tri/hoi-thoai/*.
// Bảng size chuẩn hóa bám sát tài liệu HN5-1215_BANG_SIZE_CHUAN_HOA_CHATBOT.json.
// ============================================================================

export const MOCK_FALLBACK_PRODUCTS = [
  {
    id: 'SM01',
    dbId: 1,
    name: 'Áo sơ mi poplin',
    categoryId: 'ao-so-mi',
    categoryName: 'Áo sơ mi',
    status: 'Đang bán',
    featured: true,
    material: '100% cotton poplin',
    description: 'Chất liệu: 100% cotton poplin. Dáng suông, cổ nhọn, tay dài. Giặt nhẹ với màu tương tự.',
    sizeGuide: 'Size S: Ngực 84 · Eo 66 | Size M: Ngực 88 · Eo 70 | Size L: Ngực 92 · Eo 74',
    image: '/images/ao-somi-poplin-trang.png',
    colorImages: {
      Trắng: '/images/ao-somi-poplin-trang.png',
      Hồng: '/images/ao-somi-poplin-hong.png',
    },
    variants: [
      { id: 1, sku: 'SM01-TR-S', color: 'Trắng', size: 'S', price: 399000, stock: 4, status: 'Đang bán', image: '/images/ao-somi-poplin-trang.png' },
      { id: 2, sku: 'SM01-TR-M', color: 'Trắng', size: 'M', price: 399000, stock: 5, status: 'Đang bán', image: '/images/ao-somi-poplin-trang.png' },
      { id: 3, sku: 'SM01-TR-L', color: 'Trắng', size: 'L', price: 399000, stock: 0, status: 'Hết hàng', image: '/images/ao-somi-poplin-trang.png' },
      { id: 4, sku: 'SM01-HO-M', color: 'Hồng', size: 'M', price: 419000, stock: 2, status: 'Đang bán', image: '/images/ao-somi-poplin-hong.png' },
    ],
  },
  {
    id: 'AT01',
    dbId: 14,
    name: 'Áo thun cotton',
    categoryId: 'ao-thun',
    categoryName: 'Áo thun',
    status: 'Đang bán',
    featured: true,
    material: '100% cotton chải kỹ 220gsm',
    description: 'Chất liệu: 100% cotton chải kỹ thoáng mát. Phom vừa vặn, cổ tròn giữ dáng tốt.',
    sizeGuide: 'Size S: Ngực 86 · Dài 60 | Size M: Ngực 90 · Dài 62 | Size L: Ngực 94 · Dài 64',
    image: '/images/ao-thun-cotton-thanchi.png',
    colorImages: {
      'Than chì': '/images/ao-thun-cotton-thanchi.png',
    },
    variants: [
      { id: 5, sku: 'AT01-TC-S', color: 'Than chì', size: 'S', price: 279000, stock: 8, status: 'Đang bán', image: '/images/ao-thun-cotton-thanchi.png' },
      { id: 6, sku: 'AT01-TC-M', color: 'Than chì', size: 'M', price: 279000, stock: 11, status: 'Đang bán', image: '/images/ao-thun-cotton-thanchi.png' },
      { id: 7, sku: 'AT01-TC-L', color: 'Than chì', size: 'L', price: 279000, stock: 3, status: 'Đang bán', image: '/images/ao-thun-cotton-thanchi.png' },
    ],
  },
  {
    id: 'QU01',
    dbId: 27,
    name: 'Quần ly suông',
    categoryId: 'quan-cong-so',
    categoryName: 'Quần công sở',
    status: 'Đang bán',
    featured: true,
    material: 'Vải tuytsi công sở ít nhăn',
    description: 'Chất liệu: Vải tuytsi mềm rũ, xếp ly đôi phía trước giúp tôn dáng.',
    sizeGuide: 'Size S: Eo 66 · Mông 90 | Size M: Eo 70 · Mông 94 | Size L: Eo 74 · Mông 98',
    image: '/images/quan-ly-suong-den.png',
    colorImages: {
      Đen: '/images/quan-ly-suong-den.png',
    },
    variants: [
      { id: 8, sku: 'QU01-DE-S', color: 'Đen', size: 'S', price: 549000, stock: 3, status: 'Đang bán', image: '/images/quan-ly-suong-den.png' },
      { id: 9, sku: 'QU01-DE-M', color: 'Đen', size: 'M', price: 549000, stock: 6, status: 'Đang bán', image: '/images/quan-ly-suong-den.png' },
      { id: 10, sku: 'QU01-DE-L', color: 'Đen', size: 'L', price: 549000, stock: 4, status: 'Đang bán', image: '/images/quan-ly-suong-den.png' },
    ],
  },
  {
    id: 'VA01',
    dbId: 39,
    name: 'Váy chữ A',
    categoryId: 'chan-vay',
    categoryName: 'Chân váy',
    status: 'Đang bán',
    featured: true,
    material: 'Vải chéo dày dặn có lớp lót',
    description: 'Chất liệu: Vải chéo cao cấp giữ phom chữ A thanh lịch, khóa kéo ẩn phía sau.',
    sizeGuide: 'Size S: Eo 64 · Dài 70 | Size M: Eo 68 · Dài 72 | Size L: Eo 72 · Dài 74',
    image: '/images/vay-chu-a-den.png',
    colorImages: {
      Đen: '/images/vay-chu-a-den.png',
    },
    variants: [
      { id: 11, sku: 'VA01-DE-S', color: 'Đen', size: 'S', price: 509000, stock: 7, status: 'Đang bán', image: '/images/vay-chu-a-den.png' },
      { id: 12, sku: 'VA01-DE-M', color: 'Đen', size: 'M', price: 509000, stock: 5, status: 'Đang bán', image: '/images/vay-chu-a-den.png' },
    ],
  },
];

export const MOCK_PAUSED_CONFIG = {
  hotline: '0989 491 137',
  email: 'cskh@hact.vn',
  workingHours: '08:30 – 21:30 (Thứ 2 – Chủ nhật)',
  defaultPauseReason:
    'Hệ thống Trợ lý AI HACT đang tạm dừng để bảo trì dữ liệu tồn kho và cập nhật bảng kích cỡ mới.',
  estimatedResume: 'Dự kiến hoạt động trở lại trong ít phút.',
  returnPolicy:
    'Miễn phí đổi trả trong vòng 7 ngày đối với sản phẩm còn nguyên tem mác, chưa qua sử dụng.',
  shippingPolicy:
    'Giao hàng toàn quốc từ 2–4 ngày làm việc. Áp dụng mã HACT50 giảm 50.000 ₫ cho đơn từ 500.000 ₫.',
};

export const SUPPORT_TOPICS = [
  { value: 'TU_VAN_SIZE', label: 'Tư vấn kích cỡ & số đo' },
  { value: 'TON_KHO_MAU_SAC', label: 'Kiểm tra tồn kho & màu sắc' },
  { value: 'DON_HANG_THANH_TOAN', label: 'Hỗ trợ đơn hàng & thanh toán' },
  { value: 'DOI_TRA_BAO_HANH', label: 'Chính sách đổi trả 7 ngày' },
  { value: 'PHOI_DO_CONG_SO', label: 'Tư vấn phối đồ công sở' },
  { value: 'KHAC', label: 'Yêu cầu hỗ trợ khác' },
];

export const SUPPORT_PRIORITIES = [
  { value: 'BINH_THUONG', label: 'Bình thường' },
  { value: 'GAP', label: 'Cần hỗ trợ gấp' },
];

export const CONVERSATION_STATUS_META = {
  CHO_NHAN_VIEN: {
    label: 'Chờ tiếp nhận',
    shortLabel: 'Chờ nhân viên',
    style: { backgroundColor: '#fff8e1', color: '#8d6e00' },
  },
  NHAN_VIEN_DANG_XU_LY: {
    label: 'Nhân viên đang xử lý',
    shortLabel: 'Đang hỗ trợ',
    style: { backgroundColor: '#eef6ef', color: '#1b5e20' },
  },
  AI_DANG_XU_LY: {
    label: 'AI đang xử lý',
    shortLabel: 'AI tự động',
    style: { backgroundColor: '#eef4ff', color: '#1d4ed8' },
  },
  DA_DONG: {
    label: 'Đã đóng',
    shortLabel: 'Đã đóng',
    style: { backgroundColor: '#f2ece9', color: '#62575b' },
  },
};

export const PRODUCT_QUESTION_TEMPLATES = [
  {
    id: 'stock',
    label: 'Mẫu này còn hàng không?',
    buildQuestion: (product, variant) =>
      product
        ? `${product.name}${variant ? ` màu ${variant.color} size ${variant.size}` : ''} hiện còn hàng không shop?`
        : 'Các mẫu áo sơ mi nổi bật hiện còn hàng không shop?',
  },
  {
    id: 'price',
    label: 'Giá & ưu đãi mã giảm giá',
    buildQuestion: (product) =>
      product
        ? `${product.name} giá bao nhiêu và có áp dụng mã giảm giá HACT50 không?`
        : 'Shop đang có ưu đãi mã giảm giá nào?',
  },
  {
    id: 'material',
    label: 'Chất liệu & cách bảo quản',
    buildQuestion: (product) =>
      product
        ? `Chất liệu và hướng dẫn giặt bảo quản của ${product.name} như thế nào?`
        : 'Chất liệu vải các mẫu công sở HACT có dễ nhăn không?',
  },
  {
    id: 'size',
    label: 'Hỏi size cho 1m60 · 52kg',
    buildQuestion: (product) =>
      product
        ? `Mình cao 1m60 nặng 52kg thì mặc ${product.name} size nào vừa đẹp?`
        : 'Mình cao 1m60 nặng 52kg thì mặc áo sơ mi size nào vừa?',
  },
  {
    id: 'policy',
    label: 'Đổi trả & giao hàng',
    buildQuestion: () =>
      'Chính sách đổi size trong 7 ngày và thời gian giao hàng toàn quốc như thế nào?',
  },
  {
    id: 'styling',
    label: 'Gợi ý phối đồ đi làm',
    buildQuestion: (product) =>
      product
        ? `Gợi ý cách phối đồ công sở thanh lịch cùng ${product.name} giúp mình nhé.`
        : 'Gợi ý set đồ đi làm thanh lịch tại HACT giúp mình nhé.',
  },
];

export const SIZE_FINDER_PRESETS = [
  { label: '1m55 · 45kg (Size S)', heightCm: '155', weightKg: '45', chestCm: '82', waistCm: '64', hipCm: '88' },
  { label: '1m60 · 52kg (Size M)', heightCm: '160', weightKg: '52', chestCm: '87', waistCm: '68', hipCm: '92' },
  { label: '1m66 · 59kg (Size L)', heightCm: '166', weightKg: '59', chestCm: '91', waistCm: '72', hipCm: '96' },
  { label: '1m68 · 68kg (Ngoài chuẩn L)', heightCm: '168', weightKg: '68', chestCm: '96', waistCm: '78', hipCm: '102' },
];

// Bảng size chuẩn hóa 4 nhóm hàng HACT (mock Frontend theo tài liệu HN5-1215)
export const CHATBOT_SIZE_CHART_MOCK = {
  'ao-so-mi': {
    key: 'ao-so-mi',
    label: 'Áo sơ mi',
    prefix: 'SM',
    priorityMetrics: ['chest', 'waist'],
    baseSummary: 'Size S: Ngực 84 · Eo 66 | Size M: Ngực 88 · Eo 70 | Size L: Ngực 92 · Eo 74',
    sizes: [
      {
        size: 'S',
        height: { min: 150, max: 158 },
        weight: { min: 42, max: 48 },
        measurements: { chest: { min: 80, max: 84, std: 84 }, waist: { min: 62, max: 66, std: 66 }, length: 62 },
        note: 'Phù hợp vóc dáng nhỏ nhắn, mặc vừa vặn phom công sở chuẩn.',
      },
      {
        size: 'M',
        height: { min: 156, max: 164 },
        weight: { min: 49, max: 55 },
        measurements: { chest: { min: 85, max: 88, std: 88 }, waist: { min: 67, max: 70, std: 70 }, length: 64 },
        note: 'Phù hợp vóc dáng trung bình, phổ biến nhất tại HACT.',
      },
      {
        size: 'L',
        height: { min: 162, max: 170 },
        weight: { min: 56, max: 63 },
        measurements: { chest: { min: 89, max: 92, std: 92 }, waist: { min: 71, max: 74, std: 74 }, length: 66 },
        note: 'Phù hợp vóc dáng cao hoặc khách thích mặc rộng rãi, thoải mái vai và ngực.',
      },
    ],
    modelNotes: [
      {
        codes: ['SM06'],
        note: 'Mẫu dáng rộng (oversize) rộng sẵn; nếu thích mặc gọn có thể cân nhắc giữ đúng hoặc lùi 1 size khi ở sát ngưỡng dưới.',
      },
      {
        codes: ['SM02', 'SM07'],
        note: 'Chất liệu linen / vải đũi tự nhiên không co giãn; nếu số đo ở ranh giới 2 size hoặc vai rộng, nên chọn size lớn hơn.',
      },
    ],
  },
  'ao-thun': {
    key: 'ao-thun',
    label: 'Áo thun',
    prefix: 'AT',
    priorityMetrics: ['chest'],
    baseSummary: 'Size S: Ngực 86 · Dài 60 | Size M: Ngực 90 · Dài 62 | Size L: Ngực 94 · Dài 64',
    sizes: [
      {
        size: 'S',
        height: { min: 150, max: 158 },
        weight: { min: 42, max: 49 },
        measurements: { chest: { min: 82, max: 86, std: 86 }, waist: { min: 62, max: 68, std: 66 }, length: 60 },
        note: 'Phom gọn gàng, dễ sơ vin với quần tây hoặc chân váy.',
      },
      {
        size: 'M',
        height: { min: 157, max: 165 },
        weight: { min: 50, max: 57 },
        measurements: { chest: { min: 87, max: 90, std: 90 }, waist: { min: 69, max: 74, std: 70 }, length: 62 },
        note: 'Phom tiêu chuẩn thoải mái cho mặc hằng ngày.',
      },
      {
        size: 'L',
        height: { min: 163, max: 172 },
        weight: { min: 58, max: 66 },
        measurements: { chest: { min: 91, max: 94, std: 94 }, waist: { min: 75, max: 80, std: 76 }, length: 64 },
        note: 'Phù hợp khách cao hoặc thích dáng suông rộng thoáng mát.',
      },
    ],
    modelNotes: [
      {
        codes: ['AT03', 'AT08', 'AT09'],
        note: 'Chất gân mịn / dệt kim ôm nhẹ co giãn; nếu không thích mặc ôm sát cơ thể, khuyên tăng 1 size.',
      },
      {
        codes: ['AT05', 'AT06'],
        note: 'Phom tay lỡ / dáng rộng thoải mái, giữ đúng size theo chiều cao và cân nặng.',
      },
    ],
  },
  'quan-cong-so': {
    key: 'quan-cong-so',
    label: 'Quần công sở',
    prefix: 'QU',
    priorityMetrics: ['waist', 'hip'],
    baseSummary: 'Size S: Eo 66 · Mông 90 | Size M: Eo 70 · Mông 94 | Size L: Eo 74 · Mông 98',
    sizes: [
      {
        size: 'S',
        height: { min: 150, max: 158 },
        weight: { min: 42, max: 48 },
        measurements: { waist: { min: 62, max: 66, std: 66 }, hip: { min: 86, max: 90, std: 90 }, length: 94 },
        note: 'Ôm gọn vòng eo 62–66cm, chiều dài ống chuẩn cho chiều cao 1m53–1m58.',
      },
      {
        size: 'M',
        height: { min: 157, max: 165 },
        weight: { min: 49, max: 55 },
        measurements: { waist: { min: 67, max: 70, std: 70 }, hip: { min: 91, max: 94, std: 94 }, length: 96 },
        note: 'Phom công sở tiêu chuẩn cho vòng eo 67–70cm, tôn dáng thẳng chân.',
      },
      {
        size: 'L',
        height: { min: 163, max: 171 },
        weight: { min: 56, max: 63 },
        measurements: { waist: { min: 71, max: 74, std: 74 }, hip: { min: 95, max: 98, std: 98 }, length: 98 },
        note: 'Thoải mái phần hông và đùi cho vòng eo 71–74cm.',
      },
    ],
    modelNotes: [
      {
        codes: ['QU10'],
        note: 'Thiết kế cạp chun sau lưng co giãn thêm 2–3cm, linh hoạt khi số đo eo sát ngưỡng trên.',
      },
      {
        codes: ['QU04', 'QU06', 'QU12'],
        note: 'Phom đứng và ôm phần đùi hơn; nếu đùi lớn hoặc số đo giữa 2 size, khuyên tăng 1 size.',
      },
      {
        codes: ['QU01', 'QU03'],
        note: 'Ống rộng/suông che khuyết điểm đùi tốt, ưu tiên chọn chuẩn theo số đo vòng eo.',
      },
    ],
  },
  'chan-vay': {
    key: 'chan-vay',
    label: 'Chân váy',
    prefix: 'VA',
    priorityMetrics: ['waist', 'hip'],
    baseSummary: 'Size S: Eo 64 · Dài 70 | Size M: Eo 68 · Dài 72 | Size L: Eo 72 · Dài 74',
    sizes: [
      {
        size: 'S',
        height: { min: 150, max: 158 },
        weight: { min: 42, max: 48 },
        measurements: { waist: { min: 60, max: 64, std: 64 }, hip: { min: 86, max: 90, std: 90 }, length: 70 },
        note: 'Chiều dài 70cm qua gối thanh lịch, ôm chuẩn vòng eo 60–64cm.',
      },
      {
        size: 'M',
        height: { min: 157, max: 165 },
        weight: { min: 49, max: 55 },
        measurements: { waist: { min: 65, max: 68, std: 68 }, hip: { min: 91, max: 94, std: 94 }, length: 72 },
        note: 'Chiều dài 72cm chuẩn công sở, phù hợp vòng eo 65–68cm.',
      },
      {
        size: 'L',
        height: { min: 163, max: 171 },
        weight: { min: 56, max: 63 },
        measurements: { waist: { min: 69, max: 72, std: 72 }, hip: { min: 95, max: 98, std: 98 }, length: 74 },
        note: 'Chiều dài 74cm tôn dáng, phù hợp vòng eo 69–72cm.',
      },
    ],
    modelNotes: [
      {
        codes: ['VA04', 'VA09'],
        note: 'Dáng bút chì / xẻ trước ôm hông mông; cần đối chiếu cả vòng eo và vòng mông, ưu tiên chọn theo số đo lớn hơn.',
      },
      {
        codes: ['VA01', 'VA02', 'VA10', 'VA12'],
        note: 'Tùng váy xòe chữ A / xếp ly thoải mái phần hông, ưu tiên chọn chuẩn theo số đo vòng eo.',
      },
    ],
  },
};

export const STAFF_QUICK_REPLIES = [
  {
    label: 'Chào & tiếp nhận',
    text: 'Chào bạn, nhân viên HACT đã tiếp nhận hội thoại và đang kiểm tra thông tin giúp bạn ngay ạ.',
  },
  {
    label: 'Báo còn sẵn kho Q1',
    text: 'Mẫu này hiện còn sẵn tại kho Quận 1. Bạn cho mình xin số đo hoặc chiều cao/cân nặng để giữ size đẹp nhất nhé!',
  },
  {
    label: 'Đổi size miễn phí 7 ngày',
    text: 'HACT hỗ trợ miễn phí đổi size trong vòng 7 ngày kể từ khi nhận hàng (còn nguyên tem mác) nên bạn cứ yên tâm đặt nhé.',
  },
  {
    label: 'Gợi ý QU10 / SM06',
    text: 'Với số đo của bạn, mình khuyên chọn các mẫu cạp chun / dáng suông như QU10 hoặc SM06 sẽ rất thoải mái ạ.',
  },
];

function minutesAgoIso(mins) {
  return new Date(Date.now() - mins * 60 * 1000).toISOString();
}

// Danh sách hội thoại mẫu giả lập (Frontend Mock Data cho HN5-1219)
export function createInitialMockConversations() {
  return [
    {
      mahoithoai: 1001,
      maHienThi: 'HT-1001',
      trangthai: 'CHO_NHAN_VIEN',
      mucDoUuTien: 'GAP',
      chuDe: 'TU_VAN_SIZE',
      chuDeLabel: 'Tư vấn kích cỡ & số đo',
      khachHang: {
        hoten: 'Mai An',
        lienHe: '0901234567',
        email: 'maian@gmail.com',
      },
      sanPham: {
        id: 'SM01',
        name: 'Áo sơ mi poplin',
        sku: 'SM01-TR-L',
        color: 'Trắng',
        size: 'L',
        price: 399000,
        image: '/images/ao-somi-poplin-trang.png',
      },
      lyDoChuyen: 'Khách cần kiểm tra lịch về hàng màu Trắng size L (đang hết tồn kho) và hỏi đặt giữ 2 chiếc.',
      nhanVienTiepNhan: null,
      thoiGianTiepNhan: null,
      ngayTao: minutesAgoIso(18),
      ngayCapNhat: minutesAgoIso(4),
      isMockData: true,
      tinNhan: [
        {
          id: 'm-1001-1',
          nguoigui: 'KHACH_HANG',
          noidung: 'Áo sơ mi poplin màu Trắng size L khi nào có hàng lại vậy shop?',
          thoigian: minutesAgoIso(18),
        },
        {
          id: 'm-1001-2',
          nguoigui: 'CHATBOT_AI',
          noidung:
            'Dạ hiện Áo sơ mi poplin (SM01-TR-L, Trắng / L) đang tạm hết hàng (tồn kho 0). Màu Trắng size M còn 5 chiếc và màu Hồng size M còn 2 chiếc ạ.',
          thoigian: minutesAgoIso(17),
        },
        {
          id: 'm-1001-3',
          nguoigui: 'KHACH_HANG',
          noidung: 'Mình cần đặt 2 chiếc size L cho tuần sau họp công ty, cho mình gặp nhân viên hỏi lịch về hàng nhé.',
          thoigian: minutesAgoIso(5),
        },
        {
          id: 'm-1001-4',
          nguoigui: 'HE_THONG',
          noidung: 'Khách hàng đã gửi yêu cầu chuyển hội thoại sang nhân viên hỗ trợ (Ưu tiên: Cần hỗ trợ gấp).',
          thoigian: minutesAgoIso(4),
        },
      ],
    },
    {
      mahoithoai: 1002,
      maHienThi: 'HT-1002',
      trangthai: 'CHO_NHAN_VIEN',
      mucDoUuTien: 'BINH_THUONG',
      chuDe: 'TU_VAN_SIZE',
      chuDeLabel: 'Tư vấn kích cỡ & số đo',
      khachHang: {
        hoten: 'Quỳnh Trà',
        lienHe: '0903456789',
        email: 'quynhtra@gmail.com',
      },
      sanPham: {
        id: 'QU10',
        name: 'Quần cạp chun',
        sku: 'QU10-DE-M',
        color: 'Đen',
        size: 'M',
        price: 729000,
        image: '/images/quan-ong-dung-xam.jpg',
      },
      lyDoChuyen: 'Số đo khách vượt ngưỡng size L chuẩn (1m68 · 68kg), cần nhân viên tư vấn độ co giãn mẫu cạp chun QU10.',
      nhanVienTiepNhan: null,
      thoiGianTiepNhan: null,
      ngayTao: minutesAgoIso(29),
      ngayCapNhat: minutesAgoIso(11),
      isMockData: true,
      tinNhan: [
        {
          id: 'm-1002-1',
          nguoigui: 'KHACH_HANG',
          noidung: 'Mình cao 1m68 nặng 68kg, eo 76cm có mặc vừa quần công sở size L không?',
          thoigian: minutesAgoIso(29),
        },
        {
          id: 'm-1002-2',
          nguoigui: 'CHATBOT_AI',
          noidung:
            'Dạ hiện Quần công sở HACT có 3 size S, M, L (size L chuẩn đến eo 74cm, khoảng 63kg). Với eo 76cm, bạn có thể tham khảo Quần cạp chun (QU10) có chun co giãn thêm 2–3cm hoặc bấm chuyển nhân viên để đo thực tế sản phẩm ạ.',
          thoigian: minutesAgoIso(28),
        },
        {
          id: 'm-1002-3',
          nguoigui: 'HE_THONG',
          noidung: 'Khách hàng đã bấm chuyển hội thoại để nhân viên đo thông số mẫu QU10 thực tế.',
          thoigian: minutesAgoIso(11),
        },
      ],
    },
    {
      mahoithoai: 1003,
      maHienThi: 'HT-1003',
      trangthai: 'CHO_NHAN_VIEN',
      mucDoUuTien: 'BINH_THUONG',
      chuDe: 'DOI_TRA_BAO_HANH',
      chuDeLabel: 'Chính sách đổi trả 7 ngày',
      khachHang: {
        hoten: 'Minh Thư',
        lienHe: '0938112233',
        email: 'minhthu.hcm@gmail.com',
      },
      sanPham: {
        id: 'VA04',
        name: 'Váy dáng bút chì',
        sku: 'VA04-DE-M',
        color: 'Đen',
        size: 'M',
        price: 569000,
        image: '/images/vay-but-chi-xam.jpg',
      },
      lyDoChuyen: 'Khách vừa nhận đơn hàng muốn đổi từ size M sang size L theo chính sách 7 ngày.',
      nhanVienTiepNhan: null,
      thoiGianTiepNhan: null,
      ngayTao: minutesAgoIso(42),
      ngayCapNhat: minutesAgoIso(23),
      isMockData: true,
      tinNhan: [
        {
          id: 'm-1003-1',
          nguoigui: 'KHACH_HANG',
          noidung: 'Mình vừa nhận Váy dáng bút chì VA04 size M nhưng phần mông hơi ôm, mình muốn đổi sang size L thì gửi về đâu?',
          thoigian: minutesAgoIso(42),
        },
        {
          id: 'm-1003-2',
          nguoigui: 'CHATBOT_AI',
          noidung:
            'Dạ HACT miễn phí đổi size trong 7 ngày khi sản phẩm còn nguyên tem mác, chưa qua sử dụng. Bạn hãy chuyển hội thoại cho nhân viên để tạo phiếu đổi hàng nhanh nhất nhé!',
          thoigian: minutesAgoIso(41),
        },
        {
          id: 'm-1003-3',
          nguoigui: 'HE_THONG',
          noidung: 'Khách hàng đã gửi yêu cầu nhân viên hỗ trợ tạo phiếu đổi size.',
          thoigian: minutesAgoIso(23),
        },
      ],
    },
    {
      mahoithoai: 1004,
      maHienThi: 'HT-1004',
      trangthai: 'NHAN_VIEN_DANG_XU_LY',
      mucDoUuTien: 'BINH_THUONG',
      chuDe: 'DON_HANG_THANH_TOAN',
      chuDeLabel: 'Hỗ trợ đơn hàng & thanh toán',
      khachHang: {
        hoten: 'Thu Lan',
        lienHe: '0902345678',
        email: 'thulan@gmail.com',
      },
      sanPham: {
        id: 'QU01',
        name: 'Quần ly suông',
        sku: 'QU01-DE-M',
        color: 'Đen',
        size: 'M',
        price: 549000,
        image: '/images/quan-ly-suong-den.png',
      },
      lyDoChuyen: 'Khách nhờ kiểm tra mã HACT50 áp cho đơn mua 2 sản phẩm.',
      nhanVienTiepNhan: 'Linh Nhân Viên',
      thoiGianTiepNhan: minutesAgoIso(15),
      ngayTao: minutesAgoIso(55),
      ngayCapNhat: minutesAgoIso(9),
      isMockData: true,
      tinNhan: [
        {
          id: 'm-1004-1',
          nguoigui: 'KHACH_HANG',
          noidung: 'Mình đặt Quần ly suông QU01 giá 549.000đ có nhập được mã HACT50 giảm 50k không shop?',
          thoigian: minutesAgoIso(55),
        },
        {
          id: 'm-1004-2',
          nguoigui: 'NHAN_VIEN',
          noidung: 'Chào chị Thu Lan, đơn từ 500.000đ trở lên áp dụng được ngay mã HACT50 giảm 50.000đ tại bước giỏ hàng chị nhé!',
          thoigian: minutesAgoIso(9),
        },
      ],
    },
    {
      mahoithoai: 1005,
      maHienThi: 'HT-1005',
      trangthai: 'AI_DANG_XU_LY',
      mucDoUuTien: 'BINH_THUONG',
      chuDe: 'TON_KHO_MAU_SAC',
      chuDeLabel: 'Kiểm tra tồn kho & màu sắc',
      khachHang: {
        hoten: 'Khách vãng lai #208',
        lienHe: 'Chưa cung cấp',
        email: '',
      },
      sanPham: {
        id: 'AT01',
        name: 'Áo thun cotton',
        sku: 'AT01-TC-M',
        color: 'Than chì',
        size: 'M',
        price: 279000,
        image: '/images/ao-thun-cotton-thanchi.png',
      },
      lyDoChuyen: '',
      nhanVienTiepNhan: null,
      thoiGianTiepNhan: null,
      ngayTao: minutesAgoIso(12),
      ngayCapNhat: minutesAgoIso(10),
      isMockData: true,
      tinNhan: [
        {
          id: 'm-1005-1',
          nguoigui: 'KHACH_HANG',
          noidung: 'Áo thun cotton AT01 màu Than chì còn size S và M không?',
          thoigian: minutesAgoIso(12),
        },
        {
          id: 'm-1005-2',
          nguoigui: 'CHATBOT_AI',
          noidung: 'Dạ Áo thun cotton (AT01) màu Than chì hiện còn sẵn size S (8 chiếc) và size M (11 chiếc), đồng giá 279.000 ₫ ạ.',
          thoigian: minutesAgoIso(10),
        },
      ],
    },
    {
      mahoithoai: 1006,
      maHienThi: 'HT-1006',
      trangthai: 'DA_DONG',
      mucDoUuTien: 'BINH_THUONG',
      chuDe: 'PHOI_DO_CONG_SO',
      chuDeLabel: 'Tư vấn phối đồ công sở',
      khachHang: {
        hoten: 'Ngọc Hân',
        lienHe: '0919887766',
        email: 'ngochan@gmail.com',
      },
      sanPham: {
        id: 'VA01',
        name: 'Váy chữ A',
        sku: 'VA01-DE-S',
        color: 'Đen',
        size: 'S',
        price: 509000,
        image: '/images/vay-chu-a-den.png',
      },
      lyDoChuyen: 'Khách hỏi phối sơ mi đi kèm Váy chữ A VA01.',
      nhanVienTiepNhan: 'Linh Nhân Viên',
      thoiGianTiepNhan: minutesAgoIso(95),
      ngayTao: minutesAgoIso(110),
      ngayCapNhat: minutesAgoIso(80),
      isMockData: true,
      tinNhan: [
        {
          id: 'm-1006-1',
          nguoigui: 'KHACH_HANG',
          noidung: 'Váy chữ A đen VA01 nên phối với áo sơ mi nào của shop cho sáng da ạ?',
          thoigian: minutesAgoIso(110),
        },
        {
          id: 'm-1006-2',
          nguoigui: 'NHAN_VIEN',
          noidung: 'Chị có thể phối Váy chữ A VA01 cùng Áo sơ mi poplin trắng (SM01) hoặc màu Hồng pastel đều rất thanh lịch và sáng da ạ.',
          thoigian: minutesAgoIso(85),
        },
        {
          id: 'm-1006-3',
          nguoigui: 'KHACH_HANG',
          noidung: 'Cảm ơn shop nhiều, mình đặt cả set luôn nhé!',
          thoigian: minutesAgoIso(80),
        },
      ],
    },
  ];
}
