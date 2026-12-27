// ============================================================================
// HN5-1091 & HN5-1215 & HN5-1216: CHUẨN BẢNG SIZE HACT & ENGINE TƯ VẤN KÍCH CỠ
// 4 nhóm hàng: Áo sơ mi (SM), Áo thun (AT), Quần công sở (QU), Chân váy (VA)
// ============================================================================

const SIZE_ORDER = ['S', 'M', 'L'];

export const DEFAULT_PAUSED_INFO = {
  hotline: '',
  returnPolicy: '',
  shippingPolicy: '',
  defaultPauseReason: 'Trợ lý tự động đang tạm dừng. Bạn có thể gửi yêu cầu cho nhân viên hỗ trợ.',

};

export const SUPPORT_TOPICS = [
  { value: 'TU_VAN_SIZE', label: 'Tư vấn kích cỡ & số đo' },
  { value: 'TON_KHO_MAU_SAC', label: 'Kiểm tra tồn kho & màu sắc' },
  { value: 'DON_HANG_THANH_TOAN', label: 'Hỗ trợ đơn hàng & thanh toán' },
  { value: 'DOI_TRA_BAO_HANH', label: 'Chính sách đổi trả' },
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
  { id: 'recommend', label: 'Gợi ý sản phẩm', prompt: 'Bạn muốn tìm sản phẩm nào?' },
  { id: 'stock', label: 'Giá & tồn kho', prompt: 'Nhập tên hoặc mã sản phẩm bạn muốn kiểm tra…' },
  { id: 'size', label: 'Tìm size' },
  { id: 'order', label: 'Tra cứu đơn', prompt: 'Nhập mã đơn hàng bạn muốn tra cứu…' },
];

export const STAFF_QUICK_REPLIES = [
  { label: 'Chào khách', text: 'Chào bạn, mình có thể hỗ trợ gì cho bạn?' },
  { label: 'Hỏi mẫu & biến thể', text: 'Bạn muốn kiểm tra mẫu nào, màu và kích cỡ nào?' },
  { label: 'Hỏi mã đơn', text: 'Bạn gửi giúp mình mã đơn hàng cần kiểm tra nhé.' },
];

export const HACT_SIZE_CHARTS = {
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

export function resolveCategoryKey(input) {
  if (!input) return 'ao-so-mi';
  if (typeof input === 'string') {
    if (HACT_SIZE_CHARTS[input]) return input;
    const upper = input.toUpperCase();
    if (upper.startsWith('AT') || upper.includes('THUN')) return 'ao-thun';
    if (upper.startsWith('QU') || upper.includes('QUẦN') || upper.includes('QUAN')) return 'quan-cong-so';
    if (upper.startsWith('VA') || upper.includes('VÁY') || upper.includes('VAY')) return 'chan-vay';
    return 'ao-so-mi';
  }
  if (input.categoryId && HACT_SIZE_CHARTS[input.categoryId]) {
    return input.categoryId;
  }
  return resolveCategoryKey(input.id || input.categoryName || '');
}

function parseOptionalNumber(val) {
  if (val === '' || val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function sizeIndexFromRange(value, ranges) {
  if (value === null) return null;
  if (value < ranges[0].min - 2) return -1;
  if (value > ranges[2].max + 2) return 3;
  for (let i = 0; i < ranges.length; i += 1) {
    if (value <= ranges[i].max) return i;
  }
  return 2;
}

export function extractSizeMetricsFromText(rawText) {
  const text = String(rawText || '').toLowerCase();
  let heightCm = null;
  let weightKg = null;
  let chestCm = null;
  let waistCm = null;
  let hipCm = null;

  const mHeight = text.match(/1\s*[m.,]\s*(\d{1,2})\b/);
  if (mHeight) {
    const tail = mHeight[1].length === 1 ? `${mHeight[1]}0` : mHeight[1];
    heightCm = Number(`1${tail}`);
  } else {
    const cmHeight = text.match(/(?:cao\s*)?(1[4-8]\d)\s*(?:cm)?\b/);
    if (cmHeight) heightCm = Number(cmHeight[1]);
  }

  const wMatch =
    text.match(/(?:nặng|nang)?\s*(\d{2,3}(?:\.\d)?)\s*(?:kg|kí|ki|cân|can)\b/) ||
    text.match(/(?:nặng|nang)\s*(\d{2,3}(?:\.\d)?)\b/);
  if (wMatch) weightKg = Number(wMatch[1]);

  const chestMatch = text.match(/(?:ngực|nguc|vòng 1|v1)\s*[:=]?\s*(\d{2,3})/);
  if (chestMatch) chestCm = Number(chestMatch[1]);

  const waistMatch = text.match(/(?:eo|vòng 2|v2)\s*[:=]?\s*(\d{2,3})/);
  if (waistMatch) waistCm = Number(waistMatch[1]);

  const hipMatch = text.match(/(?:mông|mong|hông|hong|vòng 3|v3)\s*[:=]?\s*(\d{2,3})/);
  if (hipMatch) hipCm = Number(hipMatch[1]);

  let detectedCategory = null;
  if (/(chân váy|chan vay|váy|vay)/.test(text)) detectedCategory = 'chan-vay';
  else if (/(quần|quan)/.test(text)) detectedCategory = 'quan-cong-so';
  else if (/(áo thun|ao thun|thun|t-shirt)/.test(text)) detectedCategory = 'ao-thun';
  else if (/(sơ mi|so mi|somi|poplin|linen)/.test(text)) detectedCategory = 'ao-so-mi';

  const hasAnyMetric = Boolean(heightCm || weightKg || chestCm || waistCm || hipCm);
  return {
    hasAnyMetric,
    heightCm,
    weightKg,
    chestCm,
    waistCm,
    hipCm,
    detectedCategory,
  };
}

export function recommendSizeFromMetrics({
  categoryKey = 'ao-so-mi',
  productId = '',
  heightCm,
  weightKg,
  chestCm,
  waistCm,
  hipCm,
  fitPreference = 'vua-van',
  variants = [],
}) {
  const safeCatKey = resolveCategoryKey(categoryKey || productId);
  const chart = HACT_SIZE_CHARTS[safeCatKey] || HACT_SIZE_CHARTS['ao-so-mi'];
  const h = parseOptionalNumber(heightCm);
  const w = parseOptionalNumber(weightKg);
  const chest = parseOptionalNumber(chestCm);
  const waist = parseOptionalNumber(waistCm);
  const hip = parseOptionalNumber(hipCm);

  if (!h && !w && !chest && !waist && !hip) {
    return {
      ok: false,
      error: 'Vui lòng nhập ít nhất chiều cao/cân nặng hoặc số đo cơ thể (ngực, eo, mông).',
    };
  }

  if (h !== null && (h < 130 || h > 200)) {
    return { ok: false, error: 'Chiều cao hợp lệ nằm trong khoảng 130 cm – 200 cm.' };
  }
  if (w !== null && (w < 30 || w > 120)) {
    return { ok: false, error: 'Cân nặng hợp lệ nằm trong khoảng 30 kg – 120 kg.' };
  }

  const reasons = [];
  const candidateIndexes = [];
  let underRange = false;
  let overRange = false;

  const isPencilSkirt = ['VA04', 'VA09'].includes(String(productId || '').toUpperCase());

  if (chart.key === 'ao-so-mi' || chart.key === 'ao-thun') {
    if (chest !== null) {
      const idx = sizeIndexFromRange(
        chest,
        chart.sizes.map((s) => s.measurements.chest)
      );
      if (idx === -1) underRange = true;
      else if (idx === 3) overRange = true;
      else {
        candidateIndexes.push(idx);
        reasons.push(`Vòng ngực ${chest} cm khớp tốt với size ${SIZE_ORDER[idx]}.`);
      }
    }
    if (waist !== null && chart.key === 'ao-so-mi') {
      const idx = sizeIndexFromRange(
        waist,
        chart.sizes.map((s) => s.measurements.waist)
      );
      if (idx === -1) underRange = true;
      else if (idx === 3) overRange = true;
      else {
        candidateIndexes.push(idx);
        reasons.push(`Vòng eo ${waist} cm nằm trong ngưỡng size ${SIZE_ORDER[idx]}.`);
      }
    }
  } else if (chart.key === 'quan-cong-so' || chart.key === 'chan-vay') {
    if (waist !== null) {
      const idx = sizeIndexFromRange(
        waist,
        chart.sizes.map((s) => s.measurements.waist)
      );
      if (idx === -1) underRange = true;
      else if (idx === 3) overRange = true;
      else {
        candidateIndexes.push(idx);
        reasons.push(`Vòng eo ${waist} cm phù hợp với size ${SIZE_ORDER[idx]}.`);
      }
    }
    if (hip !== null && (chart.key === 'quan-cong-so' || isPencilSkirt)) {
      const idx = sizeIndexFromRange(
        hip,
        chart.sizes.map((s) => s.measurements.hip)
      );
      if (idx === -1) underRange = true;
      else if (idx === 3) overRange = true;
      else {
        candidateIndexes.push(idx);
        reasons.push(
          `Vòng mông ${hip} cm${isPencilSkirt ? ' (phom ôm bút chì/xẻ trước)' : ''} phù hợp size ${SIZE_ORDER[idx]}.`
        );
      }
    }
  }

  const heightIdx = h !== null ? sizeIndexFromRange(h, chart.sizes.map((s) => s.height)) : null;
  const weightIdx = w !== null ? sizeIndexFromRange(w, chart.sizes.map((s) => s.weight)) : null;

  if (heightIdx === -1 || weightIdx === -1) underRange = true;
  if (heightIdx === 3 || weightIdx === 3) overRange = true;

  if (candidateIndexes.length === 0) {
    if (heightIdx !== null && heightIdx >= 0 && heightIdx <= 2) {
      candidateIndexes.push(heightIdx);
      reasons.push(`Chiều cao ${h} cm nằm trong khoảng size ${SIZE_ORDER[heightIdx]}.`);
    }
    if (weightIdx !== null && weightIdx >= 0 && weightIdx <= 2) {
      candidateIndexes.push(weightIdx);
      reasons.push(`Cân nặng ${w} kg nằm trong khoảng size ${SIZE_ORDER[weightIdx]}.`);
    }
  } else if (h !== null || w !== null) {
    const hwText = [h ? `${h} cm` : null, w ? `${w} kg` : null].filter(Boolean).join(' · ');
    reasons.push(`Ưu tiên số đo cơ thể trực tiếp trước chiều cao/cân nặng (${hwText}).`);
  }

  const upperCode = String(productId || '').toUpperCase();
  const matchedModelNote = chart.modelNotes.find((m) => m.codes.includes(upperCode));

  if (overRange) {
    return {
      ok: true,
      categoryLabel: chart.label,
      recommendedSize: null,
      outOfRange: 'OVER_L',
      needsStaffConsult: true,
      headline: 'Vượt ngưỡng size L chuẩn — Nên nhận tư vấn từ nhân viên HACT',
      summary:
        'Số đo của bạn nằm ngoài bảng size S–L. Bạn có thể nhờ nhân viên kiểm tra kích thước thực tế của mẫu muốn mua.',
      reasons: [
        ...reasons,
        'Thông số vượt ngưỡng tối đa của size L hơn 2 cm/kg.',
        ...(matchedModelNote ? [matchedModelNote.note] : []),
      ],
      chartSummary: chart.baseSummary,
      stockInfo: null,
    };
  }

  let finalIdx = candidateIndexes.length > 0 ? Math.max(...candidateIndexes) : 0;
  if (underRange && candidateIndexes.length === 0) {
    finalIdx = 0;
  }

  if (fitPreference === 'thoai-mai' && finalIdx < 2 && !underRange) {
    finalIdx += 1;
    reasons.push('Đã tăng thêm 1 size theo sở thích mặc thoải mái rộng nhẹ của bạn.');
  }

  if (matchedModelNote) {
    reasons.push(`Lưu ý mẫu ${upperCode}: ${matchedModelNote.note}`);
  }

  const sizeObj = chart.sizes[finalIdx];
  const recommendedSize = sizeObj.size;

  let stockInfo = null;
  if (Array.isArray(variants) && variants.length > 0) {
    const matchingVariants = variants.filter((v) => v.size === recommendedSize);
    const inStockVariants = matchingVariants.filter((v) => Number(v.stock || 0) > 0);
    const totalStock = inStockVariants.reduce((sum, v) => sum + Number(v.stock || 0), 0);

    if (matchingVariants.length === 0) {
      const availableSizes = [...new Set(variants.filter((v) => v.stock > 0).map((v) => v.size))];
      stockInfo = {
        status: 'NOT_CARRIED',
        inStock: false,
        totalStock: 0,
        message:
          availableSizes.length > 0
            ? `Mẫu này hiện chỉ có sẵn các size ${availableSizes.join(', ')} trong kho.`
            : 'Mẫu sản phẩm hiện đang tạm hết hàng.',
        variants: [],
      };
    } else if (totalStock > 0) {
      stockInfo = {
        status: 'IN_STOCK',
        inStock: true,
        totalStock,
        message: `Size ${recommendedSize} đang còn sẵn ${totalStock} chiếc (${inStockVariants
          .map((v) => `${v.color}: ${v.stock}`)
          .join(', ')}).`,
        variants: inStockVariants,
      };
    } else {
      stockInfo = {
        status: 'OUT_OF_STOCK',
        inStock: false,
        totalStock: 0,
        message: `Size ${recommendedSize} của mẫu này hiện đang hết hàng. Bạn có thể chuyển nhân viên để kiểm tra lịch về hàng.`,
        variants: matchingVariants,
      };
    }
  }

  return {
    ok: true,
    categoryLabel: chart.label,
    recommendedSize,
    outOfRange: underRange ? 'UNDER_S' : null,
    needsStaffConsult: underRange || (stockInfo && !stockInfo.inStock),
    headline: `Size ${recommendedSize} phù hợp nhất với bạn`,
    summary: underRange
      ? `Số đo nhỏ hơn ngưỡng chuẩn size S một chút. HACT gợi ý chọn size S (${sizeObj.note}) và lưu ý có thể chỉnh sửa nhẹ nếu thích mặc ôm.`
      : sizeObj.note,
    sizeSpec: sizeObj,
    reasons,
    chartSummary: chart.baseSummary,
    stockInfo,
  };
}
