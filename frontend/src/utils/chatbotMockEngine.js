// ============================================================================
// HN5-1090: ENGINE TRẢ LỜI CÂU HỎI SẢN PHẨM (FRONTEND MOCK DATA)
// Chỉ chạy dự phòng phía Frontend khi Backend chưa có API POST /api/chatbot/hoi.
// Sử dụng dữ liệu sản phẩm thực từ StoreContext để câu trả lời luôn khớp UI.
// ============================================================================

import { formatVND } from './format';
import { MOCK_PAUSED_CONFIG } from '../data/chatbotMockData';
import { extractSizeMetricsFromText, recommendSizeFromMetrics, resolveCategoryKey } from './chatbotSizeEngine';

function findMentionedProduct(question, currentProduct, allProducts = []) {
  const q = String(question || '').toLowerCase();
  if (!Array.isArray(allProducts) || allProducts.length === 0) return currentProduct || null;

  // Ưu tiên tìm theo mã mẫu (SM01, AT01, QU01, VA01...)
  const codeMatch = q.match(/\b(sm|at|qu|va)\d{2}\b/i);
  if (codeMatch) {
    const code = codeMatch[0].toUpperCase();
    const byCode = allProducts.find((p) => p.id?.toUpperCase() === code);
    if (byCode) return byCode;
  }

  // Tìm theo tên sản phẩm cụ thể
  const byName = allProducts.find(
    (p) => p.name && q.includes(p.name.toLowerCase())
  );
  if (byName) return byName;

  return currentProduct || null;
}

export function buildProductQuestionReply({
  question,
  product,
  currentVariant,
  allProducts = [],
}) {
  const raw = String(question || '').trim();
  const q = raw.toLowerCase();
  const targetProduct = findMentionedProduct(raw, product, allProducts);

  // 1. Yêu cầu gặp nhân viên trực tiếp
  if (
    /(nhân viên|nhan vien|người thật|nguoi that|tư vấn trực tiếp|tu van truc tiep|cskh|hotline|khiếu nại|khieu nai|gặp nhân viên)/.test(
      q
    )
  ) {
    return {
      text:
        'Dạ bạn có thể bấm nút "Chuyển nhân viên hỗ trợ" ngay bên dưới để gửi yêu cầu kèm ngữ cảnh sản phẩm đang xem. Nhân viên HACT sẽ tiếp nhận trong 2–5 phút ạ!',
      suggestHandoff: true,
      intent: 'HANDOFF',
    };
  }

  // 2. Có thông số chiều cao / cân nặng / số đo -> gọi engine tìm size (HN5-1091)
  const extracted = extractSizeMetricsFromText(raw);
  if (extracted.hasAnyMetric) {
    const catKey = extracted.detectedCategory || resolveCategoryKey(targetProduct);
    const rec = recommendSizeFromMetrics({
      categoryKey: catKey,
      productId: targetProduct?.id || '',
      heightCm: extracted.heightCm,
      weightKg: extracted.weightKg,
      chestCm: extracted.chestCm,
      waistCm: extracted.waistCm,
      hipCm: extracted.hipCm,
      variants: targetProduct?.variants || [],
    });

    if (rec.ok) {
      const productLabel = targetProduct ? `${targetProduct.name} (${targetProduct.id})` : rec.categoryLabel;
      const lines = [
        rec.recommendedSize
          ? `Dạ với thông số của bạn, HACT gợi ý chọn **size ${rec.recommendedSize}** cho ${productLabel}.`
          : `Dạ với thông số của bạn cho ${productLabel}: ${rec.headline}.`,
        rec.summary,
      ];
      if (rec.stockInfo?.message) {
        lines.push(`Tình trạng kho: ${rec.stockInfo.message}`);
      }
      lines.push(`Bảng thông số chuẩn: ${rec.chartSummary}.`);

      return {
        text: lines.join('\n'),
        suggestHandoff: Boolean(rec.needsStaffConsult),
        sizeRecommendation: rec,
        intent: 'SIZE_FINDER',
      };
    }
  }

  // 3. Hỏi về bảng size chung (chưa đưa số đo)
  if (/(size|kích cỡ|kich co|số đo|so do|vừa không|vua khong)/.test(q)) {
    const guide =
      targetProduct?.sizeGuide ||
      'Size S (42–48kg) · Size M (49–55kg) · Size L (56–63kg)';
    return {
      text: targetProduct
        ? `Dạ bảng thông số của ${targetProduct.name} (${targetProduct.id}) là:\n${guide}.\nBạn có thể mở tab "Tìm kích cỡ phù hợp" hoặc nhắn chiều cao + cân nặng (VD: "1m60 52kg") để mình tư vấn chính xác nhất nhé!`
        : `Dạ HACT hiện có 3 size chuẩn S, M, L. Bạn nhắn chiều cao & cân nặng hoặc dùng công cụ "Tìm kích cỡ phù hợp" để nhận gợi ý chuẩn theo từng nhóm sản phẩm nhé!`,
      suggestSizeFinder: true,
      intent: 'SIZE_GUIDE',
    };
  }

  // 4. Hỏi tồn kho / màu sắc / còn hàng
  if (/(còn hàng|con hang|tồn kho|ton kho|hết hàng|het hang|màu|mau|sku|sẵn|san)/.test(q)) {
    if (!targetProduct) {
      return {
        text: 'Dạ bạn đang quan tâm mã sản phẩm nào (VD: SM01, AT01, QU01, VA01) để mình kiểm tra tồn kho và màu sắc ngay cho bạn ạ?',
        intent: 'STOCK',
      };
    }
    const variants = targetProduct.variants || [];
    const inStock = variants.filter((v) => Number(v.stock || 0) > 0);
    const outStock = variants.filter((v) => Number(v.stock || 0) <= 0);
    const focusNote =
      currentVariant && targetProduct.id === product?.id
        ? `Biến thể bạn đang chọn (${currentVariant.sku} · ${currentVariant.color}/${currentVariant.size}): ${
            currentVariant.stock > 0
              ? `còn ${currentVariant.stock} chiếc, giá ${formatVND(currentVariant.price)}`
              : 'tạm hết hàng'
          }.`
        : '';

    const variantSummary = inStock
      .map((v) => `• ${v.color} / Size ${v.size} (${v.sku}): còn ${v.stock} chiếc — ${formatVND(v.price)}`)
      .join('\n');

    const outNote =
      outStock.length > 0
        ? `\nTạm hết hàng: ${outStock.map((v) => `${v.color}/${v.size}`).join(', ')}.`
        : '';

    return {
      text: [
        `Dạ tình trạng tồn kho của ${targetProduct.name} (${targetProduct.id}):`,
        focusNote,
        variantSummary || 'Hiện tất cả biến thể mẫu này đang tạm hết hàng.',
        outNote,
      ]
        .filter(Boolean)
        .join('\n'),
      variantChips: variants.slice(0, 6).map((v) => ({
        sku: v.sku,
        label: `${v.color} / ${v.size}`,
        stock: v.stock,
        price: v.price,
      })),
      suggestHandoff: inStock.length === 0 || (currentVariant && currentVariant.stock <= 0),
      intent: 'STOCK',
    };
  }

  // 5. Hỏi giá & khuyến mãi
  if (/(giá|gia|bao nhiêu|bao nhieu|tiền|tien|mã giảm|ma giam|voucher|khuyến mãi|khuyen mai|hact50|hact10)/.test(q)) {
    if (targetProduct) {
      const prices = (targetProduct.variants || []).map((v) => Number(v.price || 0)).filter(Boolean);
      const minPrice = prices.length ? Math.min(...prices) : 0;
      const maxPrice = prices.length ? Math.max(...prices) : 0;
      const priceText =
        minPrice === maxPrice
          ? formatVND(minPrice)
          : `${formatVND(minPrice)} – ${formatVND(maxPrice)}`;

      return {
        text: `Dạ ${targetProduct.name} (${targetProduct.id}) đang có giá ${priceText}.\nƯu đãi hiện hành:\n• Mã HACT50: Giảm 50.000 ₫ cho đơn từ 500.000 ₫.\n• Mã HACT10: Giảm 10% cho đơn từ 300.000 ₫.\nBạn có thể áp mã trực tiếp tại trang Giỏ hàng ạ!`,
        intent: 'PRICE',
      };
    }
    return {
      text: 'Dạ HACT đang áp dụng mã HACT50 (giảm 50.000 ₫ cho đơn từ 500.000 ₫) và mã HACT10 (giảm 10% cho đơn từ 300.000 ₫). Bạn cần hỏi giá chi tiết mẫu nào ạ?',
      intent: 'PRICE',
    };
  }

  // 6. Hỏi chất liệu, mô tả, cách giặt bảo quản
  if (/(chất liệu|chat lieu|vải|vai|giặt|giat|bảo quản|bao quan|nhăn|nhan|mô tả|mo ta|phom|form)/.test(q)) {
    if (targetProduct) {
      return {
        text: `Dạ thông tin chất liệu của ${targetProduct.name} (${targetProduct.id}):\n• Chất liệu: ${
          targetProduct.material || 'Vải công sở cao cấp chọn lọc'
        }.\n• Chi tiết: ${
          targetProduct.description || 'Phom chuẩn công sở thanh lịch, thoải mái vận động cả ngày.'
        }\n• Lưu ý bảo quản: Giặt nhẹ chế độ nước lạnh, phân loại màu sáng/tối và ủi hơi nước ở nhiệt độ trung bình.`,
        intent: 'MATERIAL',
      };
    }
    return {
      text: 'Dạ các thiết kế của HACT ưu tiên chất liệu cotton poplin, linen tự nhiên và tuytsi công sở ít nhăn, thoáng mát cả ngày làm việc.',
      intent: 'MATERIAL',
    };
  }

  // 7. Đổi trả & giao hàng
  if (/(đổi trả|doi tra|đổi size|doi size|giao hàng|giao hang|ship|vận chuyển|van chuyen|bao lâu|bao lau)/.test(q)) {
    return {
      text: `Dạ chính sách mua sắm tại HACT:\n• Đổi trả: ${MOCK_PAUSED_CONFIG.returnPolicy}\n• Giao hàng: ${MOCK_PAUSED_CONFIG.shippingPolicy}\nNếu cần hỗ trợ tạo phiếu đổi size ngay, bạn có thể chuyển hội thoại cho nhân viên ạ.`,
      intent: 'POLICY',
    };
  }

  // 8. Gợi ý phối đồ
  if (/(phối đồ|phoi do|mặc với|mac voi|mix|set đồ|set do|gợi ý|goi y)/.test(q)) {
    const cat = resolveCategoryKey(targetProduct);
    const suggestion =
      cat === 'ao-so-mi' || cat === 'ao-thun'
        ? 'Quần ly suông Đen (QU01) hoặc Váy chữ A Đen (VA01) để tạo tổng thể thanh lịch, gọn dáng đi làm.'
        : 'Áo sơ mi poplin Trắng/Hồng (SM01) hoặc Áo thun cotton Than chì (AT01) sơ vin gọn gàng chuẩn phong cách tối giản HACT.';
    return {
      text: `Dạ ${
        targetProduct ? targetProduct.name : 'thiết kế này'
      } rất dễ phối cùng ${suggestion} Bạn muốn mình kiểm tra size hoặc tồn kho của set này không ạ?`,
      intent: 'STYLING',
    };
  }

  // 9. Câu hỏi chung / chưa rõ ý định
  return {
    text: targetProduct
      ? `Dạ mình đã ghi nhận câu hỏi của bạn về ${targetProduct.name} (${targetProduct.id}). Bạn có thể hỏi cụ thể hơn về giá, tồn kho theo màu/size, chất liệu, chiều cao/cân nặng để chọn size — hoặc bấm "Chuyển nhân viên hỗ trợ" để được tư vấn viên giải đáp chi tiết ạ!`
      : 'Dạ mình có thể hỗ trợ tra cứu giá, tồn kho theo màu/size, chất liệu, tư vấn chọn size theo chiều cao/cân nặng và chính sách đổi trả. Nếu cần tư vấn chuyên sâu hơn, bạn bấm "Chuyển nhân viên hỗ trợ" nhé!',
    suggestHandoff: true,
    intent: 'FALLBACK',
  };
}
