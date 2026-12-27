import React, { useCallback, useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  MessageCircle,
  PauseCircle,
  Phone,
  PlayCircle,
  RefreshCw,
  Save,
  Sparkles,
} from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import { useChatbot } from '../context/ChatbotContext';
import {
  apiAdminGetConfigs,
  apiAdminToggleChatbotStatus,
  apiAdminUpdateConfigs,
} from '../services/api';

const INITIAL_FORM = {
  CHATBOT_TEN_HIEN_THI: 'Trợ lý HACT',
  HOTLINE_CSKH: '0989 491 137',
  CHATBOT_LOI_CHAO:
    'Chào bạn! Mình là Trợ lý HACT. Mình có thể kiểm tra giá, tồn kho, gợi ý size hoặc tra cứu đơn hàng giúp bạn.',
  CHATBOT_THONG_BAO_TAM_DUNG:
    'Trợ lý tự động đang tạm dừng. Bạn vẫn có thể gửi yêu cầu cho nhân viên HACT hỗ trợ trực tiếp hoặc gọi hotline 0989 491 137.',
  CHINH_SACH_DOI_TRA:
    'Miễn phí đổi trả trong vòng 7 ngày đối với sản phẩm còn nguyên tem mác, chưa qua sử dụng.',
  CHINH_SACH_GIAO_HANG:
    'Giao hàng toàn quốc từ 2–4 ngày làm việc, miễn phí vận chuyển đơn website.',
};

// HN5-1092 & HN5-1217: Trang quản lý trạng thái bật/tắt Chatbot AI & cấu hình chính sách hệ thống (Figma 96:5708)
export default function AdminChatbotConfigPage() {
  const { setChatbotEnabled, refreshChatbotStatus } = useChatbot();

  const [dangBat, setDangBat] = useState(true);
  const [form, setForm] = useState(INITIAL_FORM);
  const [stats, setStats] = useState({
    tongPhien: 0,
    soPhienAi: 0,
    soPhienChoNhanVien: 0,
    soPhienNhanVienXuLy: 0,
    soPhienDaDong: 0,
    daCauHinhGemini: false,
    moHinhGemini: 'gemini-3-flash-preview',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const applyServerPayload = useCallback(
    (res) => {
      const enabled = Boolean(res?.dangBat ?? true);
      setDangBat(enabled);
      setChatbotEnabled(enabled);

      const cfg = res?.cauHinh || {};
      setForm({
        CHATBOT_TEN_HIEN_THI: cfg.CHATBOT_TEN_HIEN_THI || INITIAL_FORM.CHATBOT_TEN_HIEN_THI,
        HOTLINE_CSKH: cfg.HOTLINE_CSKH || INITIAL_FORM.HOTLINE_CSKH,
        CHATBOT_LOI_CHAO: cfg.CHATBOT_LOI_CHAO || INITIAL_FORM.CHATBOT_LOI_CHAO,
        CHATBOT_THONG_BAO_TAM_DUNG:
          cfg.CHATBOT_THONG_BAO_TAM_DUNG || INITIAL_FORM.CHATBOT_THONG_BAO_TAM_DUNG,
        CHINH_SACH_DOI_TRA: cfg.CHINH_SACH_DOI_TRA || INITIAL_FORM.CHINH_SACH_DOI_TRA,
        CHINH_SACH_GIAO_HANG: cfg.CHINH_SACH_GIAO_HANG || INITIAL_FORM.CHINH_SACH_GIAO_HANG,
      });

      if (res?.thongKe) {
        setStats(res.thongKe);
      }
    },
    [setChatbotEnabled]
  );

  const loadConfigs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiAdminGetConfigs();
      applyServerPayload(res);
    } catch (err) {
      setError(err?.message || 'Không thể tải cấu hình Trợ lý HACT lúc này.');
    } finally {
      setLoading(false);
    }
  }, [applyServerPayload]);

  useEffect(() => {
    loadConfigs();
  }, [loadConfigs]);

  const handleToggleStatus = async () => {
    const nextVal = !dangBat;
    setToggling(true);
    setError('');
    setNotice('');
    try {
      const res = await apiAdminToggleChatbotStatus(nextVal, form.CHATBOT_THONG_BAO_TAM_DUNG);
      applyServerPayload(res);
      await refreshChatbotStatus();
      setNotice(
        res?.message ||
          (nextVal
            ? 'Đã bật lại Trợ lý AI HACT trên toàn website.'
            : 'Đã tạm dừng Trợ lý AI HACT trên toàn website.')
      );
    } catch (err) {
      setError(err?.message || 'Không thể thay đổi trạng thái Chatbot AI.');
    } finally {
      setToggling(false);
    }
  };

  const handleSaveConfigs = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    for (const [key, val] of Object.entries(form)) {
      if (!String(val || '').trim()) {
        setError(`Vui lòng không để trống trường cấu hình ${key}.`);
        return;
      }
    }

    setSaving(true);
    try {
      const res = await apiAdminUpdateConfigs({
        CHATBOT_TEN_HIEN_THI: form.CHATBOT_TEN_HIEN_THI.trim(),
        HOTLINE_CSKH: form.HOTLINE_CSKH.trim(),
        CHATBOT_LOI_CHAO: form.CHATBOT_LOI_CHAO.trim(),
        CHATBOT_THONG_BAO_TAM_DUNG: form.CHATBOT_THONG_BAO_TAM_DUNG.trim(),
        CHINH_SACH_DOI_TRA: form.CHINH_SACH_DOI_TRA.trim(),
        CHINH_SACH_GIAO_HANG: form.CHINH_SACH_GIAO_HANG.trim(),
      });
      applyServerPayload(res);
      await refreshChatbotStatus();
      setNotice(res?.message || 'Đã lưu cấu hình Chatbot AI & chính sách cửa hàng thành công.');
    } catch (err) {
      setError(err?.message || 'Không thể lưu cấu hình Chatbot AI.');
    } finally {
      setSaving(false);
    }
  };

  const staffQueueCount = Number(stats.soPhienChoNhanVien || 0) + Number(stats.soPhienNhanVienXuLy || 0);

  return (
    <AdminLayout
      activeMenu="chatbot"
      breadcrumb="HACT.  /  Vận hành cửa hàng  /  Cấu hình chatbot"
    >
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Quản lý trạng thái &amp; Cấu hình Chatbot AI</h1>
          <p style={{ margin: '4px 0 0', fontSize: '14px', color: 'var(--color-muted)' }}>
            Điều khiển bật/tắt Trợ lý AI HACT trên toàn cửa hàng và cập nhật lời chào, chính sách hỗ trợ khách hàng
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={loading || toggling}
            onClick={loadConfigs}
          >
            <RefreshCw size={15} className={loading ? 'chatbot-spin' : ''} />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            className={dangBat ? 'btn btn-outline-danger btn-sm' : 'btn btn-primary btn-sm'}
            disabled={loading || toggling}
            onClick={handleToggleStatus}
          >
            {dangBat ? <PauseCircle size={16} /> : <PlayCircle size={16} />}
            <span>
              {toggling
                ? 'Đang cập nhật...'
                : dangBat
                ? 'Tạm dừng trợ lý AI'
                : 'Bật lại trợ lý AI'}
            </span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          className="notice-success-bar"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}
        >
          <span>{notice}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setNotice('')}>
            Đóng
          </button>
        </div>
      )}

      {error && (
        <div className="toast-banner" role="alert">
          <span>{error}</span>
        </div>
      )}

      {/* 4 KPI thực tế từ MySQL cauhinhhethong & hoithoaichatbot */}
      <div className="kpi-grid-4">
        <div className="kpi-card">
          <span className="kpi-label">Trạng thái website</span>
          <span className="kpi-value" style={{ color: dangBat ? '#1b5e20' : '#8d6e00' }}>
            {dangBat ? 'Đang hoạt động' : 'Đang tạm dừng'}
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Phiên AI xử lý / Tổng phiên</span>
          <span className="kpi-value">
            {stats.soPhienAi ?? 0} / {stats.tongPhien ?? 0} phiên
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Chờ / Nhân viên hỗ trợ</span>
          <span className="kpi-value">{staffQueueCount} phiên</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Trạng thái kết nối AI</span>
          <span className="kpi-value" style={{ fontSize: '15px' }}>
            {stats.daCauHinhGemini ? 'Đã kết nối AI' : 'Chưa kích hoạt'}
          </span>
        </div>
      </div>

      <div className="chatbot-config-grid">
        <form className="white-card" onSubmit={handleSaveConfigs} style={{ gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
            <h2 style={{ margin: 0, fontSize: '18px' }}>Tham số hiển thị &amp; Chính sách tư vấn</h2>
            <span
              className="status-pill"
              style={
                dangBat
                  ? { backgroundColor: '#eef6ef', color: '#1b5e20' }
                  : { backgroundColor: '#fff8e1', color: '#8d6e00' }
              }
            >
              {dangBat ? 'Đang hoạt động' : 'Đang tạm dừng'}
            </span>
          </div>

          <div className="form-grid-2">
            <div className="form-field">
              <label className="form-label" htmlFor="cfg-display-name">
                Tên hiển thị trợ lý
              </label>
              <input
                id="cfg-display-name"
                type="text"
                className="form-input"
                value={form.CHATBOT_TEN_HIEN_THI}
                onChange={(e) => setForm((p) => ({ ...p, CHATBOT_TEN_HIEN_THI: e.target.value }))}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="cfg-hotline">
                Hotline CSKH
              </label>
              <input
                id="cfg-hotline"
                type="text"
                className="form-input"
                value={form.HOTLINE_CSKH}
                onChange={(e) => setForm((p) => ({ ...p, HOTLINE_CSKH: e.target.value }))}
              />
            </div>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="cfg-greeting">
              Lời chào mặc định khi mở khung chat
            </label>
            <textarea
              id="cfg-greeting"
              className="form-input chatbot-textarea"
              rows={2}
              value={form.CHATBOT_LOI_CHAO}
              onChange={(e) => setForm((p) => ({ ...p, CHATBOT_LOI_CHAO: e.target.value }))}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="cfg-paused">
              Thông báo hiển thị khi Chatbot AI tạm dừng
            </label>
            <textarea
              id="cfg-paused"
              className="form-input chatbot-textarea"
              rows={3}
              value={form.CHATBOT_THONG_BAO_TAM_DUNG}
              onChange={(e) => setForm((p) => ({ ...p, CHATBOT_THONG_BAO_TAM_DUNG: e.target.value }))}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="cfg-return-policy">
              Chính sách đổi trả (dùng cho Trợ lý HACT)
            </label>
            <textarea
              id="cfg-return-policy"
              className="form-input chatbot-textarea"
              rows={2}
              value={form.CHINH_SACH_DOI_TRA}
              onChange={(e) => setForm((p) => ({ ...p, CHINH_SACH_DOI_TRA: e.target.value }))}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="cfg-shipping-policy">
              Chính sách giao hàng &amp; ưu đãi vận chuyển
            </label>
            <textarea
              id="cfg-shipping-policy"
              className="form-input chatbot-textarea"
              rows={2}
              value={form.CHINH_SACH_GIAO_HANG}
              onChange={(e) => setForm((p) => ({ ...p, CHINH_SACH_GIAO_HANG: e.target.value }))}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="submit" className="btn btn-primary" disabled={saving || loading}>
              <Save size={16} />
              <span>{saving ? 'Đang lưu...' : 'Lưu cấu hình'}</span>
            </button>
          </div>
        </form>

        {/* Xem trước trực quan giao diện Storefront theo 2 trạng thái Figma 98:713 / 98:822 */}
        <div className="white-card" style={{ gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={17} color="var(--color-primary)" />
            <h2 style={{ margin: 0, fontSize: '18px' }}>Xem trước phía khách hàng</h2>
          </div>

          <div className="chatbot-preview-box">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: '10px',
                borderBottom: '1px solid var(--color-border)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MessageCircle size={17} color="var(--color-primary)" />
                <strong>{form.CHATBOT_TEN_HIEN_THI}</strong>
              </div>
              <span
                className="status-pill"
                style={
                  dangBat
                    ? { backgroundColor: '#eef6ef', color: '#1b5e20' }
                    : { backgroundColor: '#fff8e1', color: '#8d6e00' }
                }
              >
                {dangBat ? 'Đang trực tuyến' : 'Đang tạm dừng'}
              </span>
            </div>

            {dangBat ? (
              <>
                <div className="chat-bubble chat-bubble--bot" style={{ maxWidth: '100%' }}>
                  <div className="chat-bubble-text">{form.CHATBOT_LOI_CHAO}</div>
                </div>
                <div className="filter-chips">
                  <span className="chat-mini-chip">Giá &amp; tồn kho mẫu này</span>
                  <span className="chat-mini-chip">Tư vấn size 1m60 · 52kg</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#1b5e20' }}>
                  <CheckCircle2 size={14} />
                  <span>Đang sử dụng dữ liệu sản phẩm và tồn kho trực tiếp từ cửa hàng</span>
                </div>
              </>
            ) : (
              <div className="chatbot-paused-card" style={{ borderStyle: 'dashed' }}>
                <div className="chatbot-paused-head">
                  <div className="chatbot-paused-icon">
                    <PauseCircle size={22} />
                  </div>
                  <div className="chatbot-paused-title-wrap">
                    <span className="status-pill chatbot-paused-pill">Chatbot AI đang tạm dừng</span>
                    <h3 className="chatbot-paused-title">Trợ lý tự động HACT tạm ngưng phản hồi</h3>
                  </div>
                </div>
                <p className="chatbot-paused-desc">{form.CHATBOT_THONG_BAO_TAM_DUNG}</p>
                <div className="chatbot-paused-meta">
                  <div className="chatbot-paused-meta-item">
                    <Phone size={14} />
                    <span>Hotline: <strong>{form.HOTLINE_CSKH}</strong></span>
                  </div>
                </div>
              </div>
            )}

            <div className="surface-card" style={{ padding: '12px', fontSize: '12px', color: 'var(--color-muted)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', color: 'var(--color-text)' }}>
                <Bot size={14} />
                <strong>Thông tin nhanh cho AI</strong>
              </div>
              <p style={{ margin: '0 0 4px' }}>• Đổi trả: {form.CHINH_SACH_DOI_TRA}</p>
              <p style={{ margin: 0 }}>• Giao hàng: {form.CHINH_SACH_GIAO_HANG}</p>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
