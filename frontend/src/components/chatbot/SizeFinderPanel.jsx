import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, ChevronDown, ChevronUp, MessageCircle, Ruler, Sparkles } from 'lucide-react';
import { CHATBOT_SIZE_CHART_MOCK, SIZE_FINDER_PRESETS } from '../../data/chatbotMockData';
import { recommendSizeFromMetrics, resolveCategoryKey } from '../../utils/chatbotSizeEngine';
import HandoffButton from './HandoffButton';

// HN5-1091: Tìm kích cỡ phù hợp (dùng trong khung chat trang sản phẩm & mở rộng trên ChatWidget)
export default function SizeFinderPanel({
  product,
  compact = false,
  onApplyRecommendedSize,
  onSendResultToChat,
}) {
  const defaultCategory = resolveCategoryKey(product);
  const [categoryKey, setCategoryKey] = useState(defaultCategory);
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [hipCm, setHipCm] = useState('');
  const [fitPreference, setFitPreference] = useState('vua-van');
  const [showMeasurements, setShowMeasurements] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [appliedNotice, setAppliedNotice] = useState('');

  useEffect(() => {
    setCategoryKey(resolveCategoryKey(product));
    setResult(null);
    setAppliedNotice('');
  }, [product?.id]);

  const handleCalculate = (e) => {
    e.preventDefault();
    setError('');
    setAppliedNotice('');

    const rec = recommendSizeFromMetrics({
      categoryKey,
      productId: product?.id || '',
      heightCm,
      weightKg,
      chestCm,
      waistCm,
      hipCm,
      fitPreference,
      variants: product?.variants || [],
    });

    if (!rec.ok) {
      setResult(null);
      setError(rec.error);
      return;
    }
    setResult(rec);
  };

  const handleApplyPreset = (preset) => {
    setHeightCm(preset.heightCm);
    setWeightKg(preset.weightKg);
    setChestCm(preset.chestCm);
    setWaistCm(preset.waistCm);
    setHipCm(preset.hipCm);
    setError('');
    setAppliedNotice('');
    const rec = recommendSizeFromMetrics({
      categoryKey,
      productId: product?.id || '',
      heightCm: preset.heightCm,
      weightKg: preset.weightKg,
      chestCm: preset.chestCm,
      waistCm: preset.waistCm,
      hipCm: preset.hipCm,
      fitPreference,
      variants: product?.variants || [],
    });
    if (rec.ok) setResult(rec);
  };

  const buildQuerySummary = () => {
    const parts = [];
    if (heightCm) parts.push(`cao ${heightCm}cm`);
    if (weightKg) parts.push(`nặng ${weightKg}kg`);
    if (chestCm) parts.push(`ngực ${chestCm}cm`);
    if (waistCm) parts.push(`eo ${waistCm}cm`);
    if (hipCm) parts.push(`mông ${hipCm}cm`);
    const targetName = product ? product.name : CHATBOT_SIZE_CHART_MOCK[categoryKey]?.label;
    return `Tìm size phù hợp cho ${targetName}: ${parts.join(', ')} (${
      fitPreference === 'thoai-mai' ? 'thích mặc rộng thoải mái' : 'mặc vừa vặn'
    }).`;
  };

  const canApplyToProduct = Boolean(
    onApplyRecommendedSize &&
      result?.recommendedSize &&
      product?.variants?.some((v) => v.size === result.recommendedSize)
  );

  return (
    <div className={`size-finder-box ${compact ? 'size-finder-box--compact' : ''}`}>
      <div className="size-finder-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Ruler size={18} color="var(--color-primary)" />
          <strong>Tìm kích cỡ phù hợp (S · M · L)</strong>
        </div>
        <span className="chatbot-mock-tag">Chuẩn bảng size HACT</span>
      </div>

      {/* Nút thử nhanh theo các nhóm vóc dáng phổ biến */}
      <div className="size-finder-presets">
        <span className="size-finder-hint">Chọn nhanh vóc dáng mẫu:</span>
        <div className="filter-chips">
          {SIZE_FINDER_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="chip-btn size-finder-preset-chip"
              onClick={() => handleApplyPreset(preset)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleCalculate} className="size-finder-form" noValidate>
        {!product && (
          <div className="form-field">
            <label className="form-label" htmlFor="sf-category">
              Nhóm sản phẩm
            </label>
            <select
              id="sf-category"
              className="form-input"
              value={categoryKey}
              onChange={(e) => setCategoryKey(e.target.value)}
            >
              {Object.values(CHATBOT_SIZE_CHART_MOCK).map((cat) => (
                <option key={cat.key} value={cat.key}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="form-grid-2">
          <div className="form-field">
            <label className="form-label" htmlFor="sf-height">
              Chiều cao (cm)
            </label>
            <input
              id="sf-height"
              type="number"
              min={130}
              max={200}
              className="form-input"
              placeholder="VD: 160"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="sf-weight">
              Cân nặng (kg)
            </label>
            <input
              id="sf-weight"
              type="number"
              min={30}
              max={120}
              className="form-input"
              placeholder="VD: 52"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
            />
          </div>
        </div>

        <div className="form-field">
          <span className="form-label">Phong cách mặc mong muốn</span>
          <div className="filter-chips">
            <button
              type="button"
              className={`chip-btn ${fitPreference === 'vua-van' ? 'active' : ''}`}
              onClick={() => setFitPreference('vua-van')}
            >
              Vừa vặn chuẩn công sở
            </button>
            <button
              type="button"
              className={`chip-btn ${fitPreference === 'thoai-mai' ? 'active' : ''}`}
              onClick={() => setFitPreference('thoai-mai')}
            >
              Thoải mái rộng nhẹ
            </button>
          </div>
        </div>

        <button
          type="button"
          className="link-inline-btn size-finder-toggle"
          onClick={() => setShowMeasurements((v) => !v)}
        >
          {showMeasurements ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          <span>
            {showMeasurements
              ? 'Ẩn số đo 3 vòng chi tiết'
              : 'Nhập thêm số đo Ngực / Eo / Mông (chính xác hơn)'}
          </span>
        </button>

        {showMeasurements && (
          <div className="size-finder-measurements">
            <div className="form-field">
              <label className="form-label" htmlFor="sf-chest">
                Vòng ngực (cm)
              </label>
              <input
                id="sf-chest"
                type="number"
                min={65}
                max={130}
                className="form-input"
                placeholder="VD: 88"
                value={chestCm}
                onChange={(e) => setChestCm(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="sf-waist">
                Vòng eo (cm)
              </label>
              <input
                id="sf-waist"
                type="number"
                min={50}
                max={115}
                className="form-input"
                placeholder="VD: 70"
                value={waistCm}
                onChange={(e) => setWaistCm(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="sf-hip">
                Vòng mông (cm)
              </label>
              <input
                id="sf-hip"
                type="number"
                min={75}
                max={135}
                className="form-input"
                placeholder="VD: 94"
                value={hipCm}
                onChange={(e) => setHipCm(e.target.value)}
              />
            </div>
          </div>
        )}

        {error && (
          <div className="field-error-text" role="alert" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <AlertCircle size={14} />
            <span>{error}</span>
          </div>
        )}

        <button type="submit" className="btn btn-primary btn-full">
          <Sparkles size={16} />
          <span>Gợi ý kích cỡ phù hợp</span>
        </button>
      </form>

      {result && (
        <div
          className={`size-result-card zoom-pop ${
            result.outOfRange === 'OVER_L' ? 'size-result-card--warn' : ''
          }`}
        >
          <div className="size-result-top">
            <div>
              <span className="size-result-eyebrow">Đề xuất cho {result.categoryLabel}</span>
              <h4 className="size-result-title">{result.headline}</h4>
            </div>
            {result.recommendedSize && (
              <span className="size-result-badge">{result.recommendedSize}</span>
            )}
          </div>

          <p className="size-result-summary">{result.summary}</p>

          {result.reasons?.length > 0 && (
            <ul className="size-result-reasons">
              {result.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          )}

          {result.stockInfo && (
            <div
              className={`size-stock-bar ${
                result.stockInfo.inStock ? 'size-stock-bar--ok' : 'size-stock-bar--out'
              }`}
            >
              {result.stockInfo.message}
            </div>
          )}

          <p className="size-chart-footnote">{result.chartSummary}</p>

          {appliedNotice && <div className="notice-success-bar">{appliedNotice}</div>}

          <div className="size-result-actions">
            {canApplyToProduct && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  onApplyRecommendedSize(result.recommendedSize);
                  setAppliedNotice(
                    `Đã chọn sẵn Size ${result.recommendedSize} trên sản phẩm phía trên.`
                  );
                }}
              >
                <Check size={15} />
                <span>Chọn Size {result.recommendedSize} ngay</span>
              </button>
            )}

            {onSendResultToChat && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onSendResultToChat(buildQuerySummary(), result)}
              >
                <MessageCircle size={15} />
                <span>Gửi kết quả vào chat</span>
              </button>
            )}

            {result.needsStaffConsult && (
              <HandoffButton
                variant="outline"
                size="sm"
                label="Nhờ nhân viên tư vấn thêm"
                prefill={{
                  topic: 'TU_VAN_SIZE',
                  note: `${buildQuerySummary()} (${result.headline})`,
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
