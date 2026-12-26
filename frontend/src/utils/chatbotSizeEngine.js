// ============================================================================
// HN5-1091: ENGINE TÌM KÍCH CỠ PHÙ HỢP (FRONTEND MOCK LOGIC)
// Dựa theo chuẩn bảng size HACT (4 nhóm hàng: Áo sơ mi, Áo thun, Quần công sở, Chân váy)
// ============================================================================

import { CHATBOT_SIZE_CHART_MOCK } from '../data/chatbotMockData';

const SIZE_ORDER = ['S', 'M', 'L'];

export function resolveCategoryKey(input) {
  if (!input) return 'ao-so-mi';
  if (typeof input === 'string') {
    if (CHATBOT_SIZE_CHART_MOCK[input]) return input;
    const upper = input.toUpperCase();
    if (upper.startsWith('AT') || upper.includes('THUN')) return 'ao-thun';
    if (upper.startsWith('QU') || upper.includes('QUẦN') || upper.includes('QUAN')) return 'quan-cong-so';
    if (upper.startsWith('VA') || upper.includes('VÁY') || upper.includes('VAY')) return 'chan-vay';
    return 'ao-so-mi';
  }
  if (input.categoryId && CHATBOT_SIZE_CHART_MOCK[input.categoryId]) {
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
  if (value < ranges[0].min - 2) return -1; // Dưới ngưỡng S > 2cm/kg
  if (value > ranges[2].max + 2) return 3; // Vượt ngưỡng L > 2cm/kg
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

  // Chiều cao: "1m60", "1m6", "1.62m", "162cm", "cao 160"
  const mHeight = text.match(/1\s*[m.,]\s*(\d{1,2})\b/);
  if (mHeight) {
    const tail = mHeight[1].length === 1 ? `${mHeight[1]}0` : mHeight[1];
    heightCm = Number(`1${tail}`);
  } else {
    const cmHeight = text.match(/(?:cao\s*)?(1[4-8]\d)\s*(?:cm)?\b/);
    if (cmHeight) heightCm = Number(cmHeight[1]);
  }

  // Cân nặng: "52kg", "nặng 52", "52 cân"
  const wMatch = text.match(/(?:nặng|nang)?\s*(\d{2,3}(?:\.\d)?)\s*(?:kg|kí|ki|cân|can)\b/) ||
    text.match(/(?:nặng|nang)\s*(\d{2,3}(?:\.\d)?)\b/);
  if (wMatch) weightKg = Number(wMatch[1]);

  // Số đo 3 vòng
  const chestMatch = text.match(/(?:ngực|nguc|vòng 1|v1)\s*[:=]?\s*(\d{2,3})/);
  if (chestMatch) chestCm = Number(chestMatch[1]);

  const waistMatch = text.match(/(?:eo|vòng 2|v2)\s*[:=]?\s*(\d{2,3})/);
  if (waistMatch) waistCm = Number(waistMatch[1]);

  const hipMatch = text.match(/(?:mông|mong|hông|hong|vòng 3|v3)\s*[:=]?\s*(\d{2,3})/);
  if (hipMatch) hipCm = Number(hipMatch[1]);

  // Kiểm tra danh mục nhắc tới trong câu hỏi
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
  fitPreference = 'vua-van', // 'vua-van' | 'thoai-mai'
  variants = [],
}) {
  const safeCatKey = resolveCategoryKey(categoryKey || productId);
  const chart = CHATBOT_SIZE_CHART_MOCK[safeCatKey] || CHATBOT_SIZE_CHART_MOCK['ao-so-mi'];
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

  // 1. Ưu tiên đối chiếu số đo cơ thể trực tiếp theo nhóm hàng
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

  // 2. Đối chiếu chiều cao & cân nặng nếu chưa có số đo hoặc bổ trợ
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

  // Lưu ý theo mã mẫu cụ thể
  const upperCode = String(productId || '').toUpperCase();
  const matchedModelNote = chart.modelNotes.find((m) => m.codes.includes(upperCode));

  // Trường hợp vượt ngưỡng size L (> 172cm / > 66kg hoặc số đo vượt L > 2cm)
  if (overRange) {
    return {
      ok: true,
      categoryLabel: chart.label,
      recommendedSize: null,
      outOfRange: 'OVER_L',
      needsStaffConsult: true,
      headline: 'Vượt ngưỡng size L chuẩn — Nên nhận tư vấn từ nhân viên HACT',
      summary:
        'Hiện danh mục chuẩn HACT có 3 size S, M, L và chưa có size XL. Với thông số hiện tại, bạn có thể tham khảo các mẫu dáng rộng / cạp chun (SM06, AT06, QU03, QU10) hoặc kết nối nhân viên để đo thực tế sản phẩm.',
      reasons: [
        ...reasons,
        'Thông số vượt ngưỡng tối đa của size L hơn 2 cm/kg.',
        ...(matchedModelNote ? [matchedModelNote.note] : []),
      ],
      chartSummary: chart.baseSummary,
      stockInfo: null,
    };
  }

  // Chọn size lớn hơn nếu 2 chỉ số rơi vào 2 size khác nhau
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

  // 3. Kiểm tra tồn kho thực tế trong variants sản phẩm đang xem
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
