// Dữ liệu mẫu chuẩn theo Figma HACT • Danh mục mẫu 50 sản phẩm (6:135) & Dữ liệu chung (6:188)

export const CATEGORIES = [
  { id: 'all', name: 'Tất cả danh mục', navName: 'Tất cả sản phẩm', count: 50 },
  { id: 'ao-so-mi', name: 'Áo sơ mi', navName: 'Áo sơ mi', count: 13 },
  { id: 'ao-thun', name: 'Áo thun', navName: 'Áo thun', count: 13 },
  { id: 'quan-cong-so', name: 'Quần công sở', navName: 'Quần công sở', count: 12 },
  { id: 'chan-vay', name: 'Chân váy', navName: 'Chân váy', count: 12 },
];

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

// 4 sản phẩm chủ đạo (xuất hiện trên Trang chủ & Quản lý sản phẩm) + 46 mẫu bổ sung đúng 50 sản phẩm Figma
const EXTRA_CATALOG_ITEMS = [
  // Áo sơ mi (SM02 - SM13)
  ['SM02', 'Áo sơ mi linen', 'ao-so-mi', 299000, ['Trắng'], '/images/ao-somi-poplin-trang.png'],
  ['SM03', 'Áo sơ mi sọc nhỏ', 'ao-so-mi', 319000, ['Trắng', 'Hồng'], '/images/ao-somi-poplin-trang.png'],
  ['SM04', 'Áo sơ mi cổ đứng', 'ao-so-mi', 339000, ['Trắng'], '/images/ao-somi-poplin-trang.png'],
  ['SM05', 'Áo sơ mi tay lỡ', 'ao-so-mi', 359000, ['Hồng', 'Trắng'], '/images/ao-somi-poplin-hong.png'],
  ['SM06', 'Áo sơ mi dáng rộng', 'ao-so-mi', 379000, ['Trắng'], '/images/ao-somi-poplin-trang.png'],
  ['SM07', 'Áo sơ mi vải đũi', 'ao-so-mi', 399000, ['Trắng', 'Hồng'], '/images/ao-somi-poplin-trang.png'],
  ['SM08', 'Áo sơ mi viền tương phản', 'ao-so-mi', 419000, ['Trắng', 'Đen'], '/images/ao-somi-poplin-trang.png'],
  ['SM09', 'Áo sơ mi xếp ly', 'ao-so-mi', 439000, ['Hồng'], '/images/ao-somi-poplin-hong.png'],
  ['SM10', 'Áo sơ mi cổ mềm', 'ao-so-mi', 459000, ['Trắng'], '/images/ao-somi-poplin-trang.png'],
  ['SM11', 'Áo sơ mi kẻ ô', 'ao-so-mi', 479000, ['Trắng', 'Đen'], '/images/ao-somi-poplin-trang.png'],
  ['SM12', 'Áo sơ mi vải chéo', 'ao-so-mi', 499000, ['Hồng', 'Trắng'], '/images/ao-somi-poplin-hong.png'],
  ['SM13', 'Áo sơ mi túi hộp', 'ao-so-mi', 519000, ['Trắng'], '/images/ao-somi-poplin-trang.png'],

  // Áo thun (AT02 - AT13)
  ['AT02', 'Áo thun cổ tròn', 'ao-thun', 299000, ['Than chì', 'Trắng'], '/images/ao-thun-cotton-thanchi.png'],
  ['AT03', 'Áo thun gân mịn', 'ao-thun', 319000, ['Than chì'], '/images/ao-thun-cotton-thanchi.png'],
  ['AT04', 'Áo thun cổ thuyền', 'ao-thun', 339000, ['Đen', 'Than chì'], '/images/ao-thun-cotton-thanchi.png'],
  ['AT05', 'Áo thun tay lỡ', 'ao-thun', 359000, ['Than chì'], '/images/ao-thun-cotton-thanchi.png'],
  ['AT06', 'Áo thun dáng rộng', 'ao-thun', 379000, ['Đen', 'Than chì'], '/images/ao-thun-cotton-thanchi.png'],
  ['AT07', 'Áo thun cổ chữ V', 'ao-thun', 399000, ['Than chì'], '/images/ao-thun-cotton-thanchi.png'],
  ['AT08', 'Áo thun dệt kim', 'ao-thun', 419000, ['Đen'], '/images/ao-thun-cotton-thanchi.png'],
  ['AT09', 'Áo thun cổ vuông', 'ao-thun', 439000, ['Than chì', 'Trắng'], '/images/ao-thun-cotton-thanchi.png'],
  ['AT10', 'Áo thun xẻ tà', 'ao-thun', 459000, ['Than chì'], '/images/ao-thun-cotton-thanchi.png'],
  ['AT11', 'Áo thun sọc ngang', 'ao-thun', 479000, ['Trắng', 'Đen'], '/images/ao-thun-cotton-thanchi.png'],
  ['AT12', 'Áo thun cotton dày', 'ao-thun', 499000, ['Than chì'], '/images/ao-thun-cotton-thanchi.png'],
  ['AT13', 'Áo thun tay dài', 'ao-thun', 519000, ['Đen', 'Than chì'], '/images/ao-thun-cotton-thanchi.png'],

  // Quần công sở (QU02 - QU12)
  ['QU02', 'Quần ống đứng', 'quan-cong-so', 569000, ['Đen'], '/images/quan-ly-suong-den.png'],
  ['QU03', 'Quần ống rộng', 'quan-cong-so', 589000, ['Đen'], '/images/quan-ly-suong-den.png'],
  ['QU04', 'Quần ống côn', 'quan-cong-so', 609000, ['Đen'], '/images/quan-ly-suong-den.png'],
  ['QU05', 'Quần linen', 'quan-cong-so', 629000, ['Đen', 'Trắng'], '/images/quan-ly-suong-den.png'],
  ['QU06', 'Quần jeans nhẹ', 'quan-cong-so', 649000, ['Đen'], '/images/quan-ly-suong-den.png'],
  ['QU07', 'Quần cạp cao', 'quan-cong-so', 669000, ['Đen'], '/images/quan-ly-suong-den.png'],
  ['QU08', 'Quần gấu lật', 'quan-cong-so', 689000, ['Đen'], '/images/quan-ly-suong-den.png'],
  ['QU09', 'Quần túi hộp', 'quan-cong-so', 709000, ['Đen'], '/images/quan-ly-suong-den.png'],
  ['QU10', 'Quần cạp chun', 'quan-cong-so', 729000, ['Đen'], '/images/quan-ly-suong-den.png'],
  ['QU11', 'Quần ống loe', 'quan-cong-so', 749000, ['Đen'], '/images/quan-ly-suong-den.png'],
  ['QU12', 'Quần vải chéo', 'quan-cong-so', 769000, ['Đen'], '/images/quan-ly-suong-den.png'],

  // Chân váy (VA02 - VA12)
  ['VA02', 'Váy xếp ly', 'chan-vay', 529000, ['Đen'], '/images/vay-chu-a-den.png'],
  ['VA03', 'Váy lụa mờ', 'chan-vay', 549000, ['Đen'], '/images/vay-chu-a-den.png'],
  ['VA04', 'Váy dáng bút chì', 'chan-vay', 569000, ['Đen'], '/images/vay-chu-a-den.png'],
  ['VA05', 'Váy cạp cao', 'chan-vay', 589000, ['Đen'], '/images/vay-chu-a-den.png'],
  ['VA06', 'Váy kẻ ô', 'chan-vay', 609000, ['Đen', 'Trắng'], '/images/vay-chu-a-den.png'],
  ['VA07', 'Váy dáng quấn', 'chan-vay', 629000, ['Đen'], '/images/vay-chu-a-den.png'],
  ['VA08', 'Váy linen', 'chan-vay', 649000, ['Đen'], '/images/vay-chu-a-den.png'],
  ['VA09', 'Váy xẻ trước', 'chan-vay', 669000, ['Đen'], '/images/vay-chu-a-den.png'],
  ['VA10', 'Váy midi', 'chan-vay', 689000, ['Đen'], '/images/vay-chu-a-den.png'],
  ['VA11', 'Váy túi ẩn', 'chan-vay', 709000, ['Đen'], '/images/vay-chu-a-den.png'],
  ['VA12', 'Váy dáng dài', 'chan-vay', 729000, ['Đen'], '/images/vay-chu-a-den.png'],
];

const FEATURED_PRODUCTS = [
  {
    id: 'SM01',
    name: 'Áo sơ mi poplin',
    categoryId: 'ao-so-mi',
    categoryName: 'Áo sơ mi',
    status: 'Đang bán',
    featured: true,
    material: '100% cotton poplin',
    description:
      'Chất liệu: 100% cotton poplin. Dáng suông, cổ nhọn, tay dài. Giặt nhẹ với màu tương tự.',
    sizeGuide: 'Size S: Ngực 84 · Eo 66  |  Size M: Ngực 88 · Eo 70  |  Size L: Ngực 92 · Eo 74',
    image: '/images/ao-somi-poplin-trang.png',
    colorImages: {
      Trắng: '/images/ao-somi-poplin-trang.png',
      Hồng: '/images/ao-somi-poplin-hong.png',
    },
    variants: [
      {
        sku: 'SM01-TR-M',
        color: 'Trắng',
        size: 'M',
        price: 399000,
        stock: 5,
        status: 'Đang bán',
        image: '/images/ao-somi-poplin-trang.png',
      },
      {
        sku: 'SM01-TR-L',
        color: 'Trắng',
        size: 'L',
        price: 399000,
        stock: 0,
        status: 'Hết hàng',
        image: '/images/ao-somi-poplin-trang.png',
      },
      {
        sku: 'SM01-HO-M',
        color: 'Hồng',
        size: 'M',
        price: 419000,
        stock: 2,
        status: 'Đang bán',
        image: '/images/ao-somi-poplin-hong.png',
      },
    ],
  },
  {
    id: 'AT01',
    name: 'Áo thun cotton',
    categoryId: 'ao-thun',
    categoryName: 'Áo thun',
    status: 'Đang bán',
    featured: true,
    material: '100% cotton chải kỹ 220gsm',
    description:
      'Chất liệu: 100% cotton chải kỹ thoáng mát. Phom vừa vặn, cổ tròn giữ dáng tốt khi giặt máy.',
    sizeGuide: 'Size S: Ngực 86 · Dài 60  |  Size M: Ngực 90 · Dài 62  |  Size L: Ngực 94 · Dài 64',
    image: '/images/ao-thun-cotton-thanchi.png',
    colorImages: {
      'Than chì': '/images/ao-thun-cotton-thanchi.png',
    },
    variants: [
      {
        sku: 'AT01-TC-S',
        color: 'Than chì',
        size: 'S',
        price: 279000,
        stock: 8,
        status: 'Đang bán',
        image: '/images/ao-thun-cotton-thanchi.png',
      },
      {
        sku: 'AT01-TC-M',
        color: 'Than chì',
        size: 'M',
        price: 279000,
        stock: 11,
        status: 'Đang bán',
        image: '/images/ao-thun-cotton-thanchi.png',
      },
    ],
  },
  {
    id: 'QU01',
    name: 'Quần ly suông',
    categoryId: 'quan-cong-so',
    categoryName: 'Quần công sở',
    status: 'Đang bán',
    featured: true,
    material: 'Vải tuytsi công sở ít nhăn',
    description:
      'Chất liệu: Vải tuytsi mềm rũ, xếp ly đôi phía trước giúp tôn dáng và thoải mái suốt ngày làm việc.',
    sizeGuide: 'Size S: Eo 66 · Mông 90  |  Size M: Eo 70 · Mông 94  |  Size L: Eo 74 · Mông 98',
    image: '/images/quan-ly-suong-den.png',
    colorImages: {
      Đen: '/images/quan-ly-suong-den.png',
    },
    variants: [
      {
        sku: 'QU01-DE-M',
        color: 'Đen',
        size: 'M',
        price: 549000,
        stock: 6,
        status: 'Đang bán',
        image: '/images/quan-ly-suong-den.png',
      },
      {
        sku: 'QU01-DE-L',
        color: 'Đen',
        size: 'L',
        price: 549000,
        stock: 4,
        status: 'Đang bán',
        image: '/images/quan-ly-suong-den.png',
      },
    ],
  },
  {
    id: 'VA01',
    name: 'Váy chữ A',
    categoryId: 'chan-vay',
    categoryName: 'Chân váy',
    status: 'Đang bán',
    featured: true,
    material: 'Vải chéo dày dặn có lớp lót',
    description:
      'Chất liệu: Vải chéo cao cấp giữ phom chữ A thanh lịch, khóa kéo ẩn phía sau kèm lớp lót lụa mềm.',
    sizeGuide: 'Size S: Eo 64 · Dài 70  |  Size M: Eo 68 · Dài 72  |  Size L: Eo 72 · Dài 74',
    image: '/images/vay-chu-a-den.png',
    colorImages: {
      Đen: '/images/vay-chu-a-den.png',
    },
    variants: [
      {
        sku: 'VA01-DE-S',
        color: 'Đen',
        size: 'S',
        price: 509000,
        stock: 7,
        status: 'Đang bán',
        image: '/images/vay-chu-a-den.png',
      },
      {
        sku: 'VA01-DE-M',
        color: 'Đen',
        size: 'M',
        price: 509000,
        stock: 5,
        status: 'Đang bán',
        image: '/images/vay-chu-a-den.png',
      },
    ],
  },
];

const CATEGORY_LABEL_MAP = {
  'ao-so-mi': 'Áo sơ mi',
  'ao-thun': 'Áo thun',
  'quan-cong-so': 'Quần công sở',
  'chan-vay': 'Chân váy',
};

const COLOR_CODE = {
  Trắng: 'TR',
  Hồng: 'HO',
  Đen: 'DE',
  'Than chì': 'TC',
};

export const INITIAL_PRODUCTS = [
  ...FEATURED_PRODUCTS,
  ...EXTRA_CATALOG_ITEMS.map(([id, name, categoryId, price, colors, img]) => {
    const colorImages = {};
    const variants = [];
    colors.forEach((c) => {
      const cImg =
        c === 'Hồng'
          ? '/images/ao-somi-poplin-hong.png'
          : c === 'Trắng' && categoryId === 'ao-so-mi'
          ? '/images/ao-somi-poplin-trang.png'
          : img;
      colorImages[c] = cImg;
      ['S', 'M', 'L'].forEach((sz, idx) => {
        variants.push({
          sku: `${id}-${COLOR_CODE[c] || 'CO'}-${sz}`,
          color: c,
          size: sz,
          price,
          stock: idx === 2 ? 3 : 6,
          status: 'Đang bán',
          image: cImg,
        });
      });
    });

    return {
      id,
      name,
      categoryId,
      categoryName: CATEGORY_LABEL_MAP[categoryId],
      status: 'Đang bán',
      featured: false,
      material: 'Vải thời trang HACT chọn lọc',
      description: `Thiết kế ${name.toLowerCase()} theo phong cách tối giản đương đại của HACT, dễ phối đồ công sở và dạo phố.`,
      sizeGuide: 'Size S: Ngực 84 · Eo 66  |  Size M: Ngực 88 · Eo 70  |  Size L: Ngực 92 · Eo 74',
      image: img,
      colorImages,
      variants,
    };
  }),
];

export const INITIAL_CART_ITEMS = [
  {
    productId: 'SM01',
    name: 'Áo sơ mi poplin',
    sku: 'SM01-TR-M',
    color: 'Trắng',
    size: 'M',
    price: 399000,
    quantity: 2,
    stock: 5,
    image: '/images/ao-somi-poplin-trang.png',
  },
];

export const INITIAL_ORDERS = [
  {
    code: 'HACT-1024',
    date: '18/12/2026',
    time: '14:35',
    shortTime: '18/12 · 14:35',
    customerName: 'Mai An',
    channel: 'Website',
    sourceMethod: 'Website',
    address: '24 Nguyễn Huệ, phường Sài Gòn, Thành phố Hồ Chí Minh',
    status: 'Chờ xác nhận',
    paymentStatus: 'Đã thanh toán',
    subtotal: 798000,
    voucherCode: 'HACT50',
    discount: 50000,
    total: 748000,
    items: [
      {
        productId: 'SM01',
        name: 'Áo sơ mi poplin',
        sku: 'SM01-TR-M',
        color: 'Trắng',
        size: 'M',
        quantity: 2,
        unitPrice: 399000,
        image: '/images/ao-somi-poplin-trang.png',
      },
    ],
    timeline: [
      { label: 'Đã tiếp nhận', adminLabel: 'Chờ xác nhận', time: '14:35 · 18/12/2026', done: true },
      { label: 'Đã xác nhận', adminLabel: 'Đã xác nhận', time: null, done: false },
      { label: 'Đang giao', adminLabel: 'Đang giao', time: null, done: false },
      { label: 'Giao thành công', adminLabel: 'Giao thành công', time: null, done: false },
    ],
  },
  {
    code: 'HACT-1025',
    date: '18/12/2026',
    time: '15:00',
    shortTime: '18/12 · 15:00',
    customerName: 'Thu Lan',
    channel: 'Tại cửa hàng',
    sourceMethod: 'Nhập tay',
    address: 'Mua trực tiếp tại cửa hàng HACT Quận 1',
    status: 'Giao thành công',
    paymentStatus: 'Đã thanh toán',
    subtotal: 419000,
    voucherCode: null,
    discount: 0,
    total: 419000,
    items: [
      {
        productId: 'SM01',
        name: 'Áo sơ mi poplin',
        sku: 'SM01-HO-M',
        color: 'Hồng',
        size: 'M',
        quantity: 1,
        unitPrice: 419000,
        image: '/images/ao-somi-poplin-hong.png',
      },
    ],
    timeline: [
      { label: 'Đã tiếp nhận', adminLabel: 'Chờ xác nhận', time: '15:00 · 18/12/2026', done: true },
      { label: 'Đã xác nhận', adminLabel: 'Đã xác nhận', time: '15:02 · 18/12/2026', done: true },
      { label: 'Đang giao', adminLabel: 'Đang giao', time: '15:05 · 18/12/2026', done: true },
      { label: 'Giao thành công', adminLabel: 'Giao thành công', time: '15:10 · 18/12/2026', done: true },
    ],
  },
  {
    code: 'HACT-1026',
    date: '18/12/2026',
    time: '15:20',
    shortTime: '18/12 · 15:20',
    customerName: 'Quỳnh Trà',
    channel: 'Facebook',
    sourceMethod: 'Facebook',
    address: '118 Điện Biên Phủ, quận Bình Thạnh, Thành phố Hồ Chí Minh',
    status: 'Đã hủy',
    paymentStatus: 'Chưa thanh toán',
    subtotal: 399000,
    voucherCode: null,
    discount: 0,
    total: 399000,
    items: [
      {
        productId: 'SM01',
        name: 'Áo sơ mi poplin',
        sku: 'SM01-TR-M',
        color: 'Trắng',
        size: 'M',
        quantity: 1,
        unitPrice: 399000,
        image: '/images/ao-somi-poplin-trang.png',
      },
    ],
    timeline: [
      { label: 'Đã tiếp nhận', adminLabel: 'Chờ xác nhận', time: '15:20 · 18/12/2026', done: true },
      { label: 'Đã hủy', adminLabel: 'Đã hủy', time: '15:45 · 18/12/2026', done: true },
    ],
  },
];
