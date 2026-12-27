import React, { useCallback, useEffect, useState } from 'react';
import { MessageCircle, PauseCircle, PlayCircle, RefreshCw, Save } from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import { useChatbot } from '../context/ChatbotContext';
import { apiAdminGetConfigs, apiAdminToggleChatbotStatus, apiAdminUpdateConfigs } from '../services/api';

const FIELDS = [
  ['CHATBOT_TEN_HIEN_THI', 'Tên hiển thị', 'text'],
  ['HOTLINE_CSKH', 'Số điện thoại hỗ trợ', 'tel'],
  ['CHATBOT_LOI_CHAO', 'Lời chào'],
  ['CHATBOT_THONG_BAO_TAM_DUNG', 'Thông báo tạm dừng'],
  ['CHINH_SACH_DOI_TRA', 'Chính sách đổi trả'],
  ['CHINH_SACH_GIAO_HANG', 'Chính sách giao hàng'],
];

export default function AdminChatbotConfigPage() {
  const { setChatbotEnabled, refreshChatbotStatus } = useChatbot();
  const [enabled, setEnabled] = useState(null);
  const [form, setForm] = useState(null);
  const [aiConfigured, setAiConfigured] = useState(null);
  const [busy, setBusy] = useState('load');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const applyStatus = useCallback((value) => {
    setEnabled(value);
    setChatbotEnabled(value);
  }, [setChatbotEnabled]);

  const load = useCallback(async () => {
    setBusy('load'); setError(''); setNotice('');
    try {
      const res = await apiAdminGetConfigs();
      applyStatus(res.dangBat);
      setAiConfigured(res.thongKe?.daCauHinhGemini ?? null);
      setForm(Object.fromEntries(FIELDS.map(([key]) => [key, res.cauHinh?.[key] ?? ''])));
    } catch {
      setError('Không thể tải cấu hình trợ lý. Vui lòng làm mới để thử lại.');
    } finally { setBusy(''); }
  }, [applyStatus]);
  useEffect(() => { load(); }, [load]);

  const toggle = async () => {
    setError(''); setNotice('');
    const message = form.CHATBOT_THONG_BAO_TAM_DUNG.trim();
    if (enabled && !message) { setError('Vui lòng nhập thông báo tạm dừng.'); return; }
    setBusy('toggle');
    try {
      const res = await apiAdminToggleChatbotStatus(!enabled, message);
      applyStatus(res.dangBat);
      await refreshChatbotStatus();
      setNotice(res.dangBat ? 'Đã bật trợ lý.' : 'Đã tạm dừng trợ lý.');
    } catch { setError('Không thể đổi trạng thái trợ lý. Vui lòng thử lại.'); }
    finally { setBusy(''); }
  };

  const save = async (event) => {
    event.preventDefault(); setError(''); setNotice('');
    const values = {};
    for (const [key, label] of FIELDS) {
      values[key] = form[key].trim();
      if (!values[key]) {
        setError(`Vui lòng nhập ${label.toLowerCase()}.`);
        document.getElementById(`cfg-${key}`)?.focus();
        return;
      }
    }
    setBusy('save');
    try {
      const res = await apiAdminUpdateConfigs(values);
      applyStatus(res.dangBat);
      setForm(Object.fromEntries(FIELDS.map(([key]) => [key, res.cauHinh?.[key] ?? values[key]])));
      await refreshChatbotStatus(); setNotice('Đã lưu cấu hình.');
    } catch { setError('Không thể lưu cấu hình. Vui lòng thử lại.'); }
    finally { setBusy(''); }
  };

  return (
    <AdminLayout activeMenu="chatbot" breadcrumb="HACT.  /  Vận hành cửa hàng  /  Cấu hình chatbot">
      <div className="admin-page-header">
        <h1 className="admin-page-title">Cấu hình chatbot</h1>
        <div className="admin-header-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={load} disabled={!!busy}>
            <RefreshCw size={15} /> {busy === 'load' ? 'Đang tải…' : 'Làm mới'}
          </button>
          {form && <button type="button" className={enabled ? 'btn btn-outline-danger btn-sm' : 'btn btn-primary btn-sm'} onClick={toggle} disabled={!!busy}>
            {enabled ? <PauseCircle size={16} /> : <PlayCircle size={16} />}
            {busy === 'toggle' ? 'Đang cập nhật…' : enabled ? 'Tạm dừng trợ lý' : 'Bật trợ lý'}
          </button>}
        </div>
      </div>
      {aiConfigured === false && <p className="toast-banner" role="status">Chưa cấu hình dịch vụ AI. Liên hệ quản trị hệ thống để kích hoạt trả lời tự động.</p>}
      {notice && <div className="notice-success-bar" role="status">{notice}</div>}
      {error && <div className="toast-banner" role="alert">{error}</div>}
      {form && <div className="chatbot-config-grid">
        <form className="white-card" style={{ gap: 16 }} onSubmit={save}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Nội dung tư vấn</h2>
          {FIELDS.map(([key, label, type]) => {
            const props = { id: `cfg-${key}`, value: form[key], disabled: !!busy, onChange: (e) => setForm({ ...form, [key]: e.target.value }) };
            return <div className="form-field" key={key}>
              <label className="form-label" htmlFor={props.id}>{label}</label>
              {type ? <input {...props} type={type} className="form-input" /> : <textarea {...props} rows={2} className="form-input chatbot-textarea" />}
            </div>;
          })}
          <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-end' }} disabled={!!busy}>
            <Save size={16} /> {busy === 'save' ? 'Đang lưu…' : 'Lưu cấu hình'}
          </button>
        </form>
        <section className="white-card" style={{ gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Xem trước khung chat</h2>
          <div className="chatbot-preview-box">
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <MessageCircle size={17} /><strong>{form.CHATBOT_TEN_HIEN_THI}</strong>
              <span className="status-pill">{enabled ? 'Đang bật' : 'Tạm dừng'}</span>
            </div>
            <div className="chat-bubble chat-bubble--bot"><div className="chat-bubble-text">
              {enabled ? form.CHATBOT_LOI_CHAO : form.CHATBOT_THONG_BAO_TAM_DUNG}
            </div></div>
            {!enabled && form.HOTLINE_CSKH && <span>Liên hệ: {form.HOTLINE_CSKH}</span>}
          </div>
        </section>
      </div>}
    </AdminLayout>
  );
}
