import React, { useEffect, useState } from 'react';
import { CheckCircle2, Headphones, MessageSquare, Send, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useChatbot } from '../../context/ChatbotContext';
import { SUPPORT_PRIORITIES, SUPPORT_TOPICS } from '../../data/chatbotMockData';
import { VN_PHONE_REGEX } from '../../utils/orderHelpers';
import { formatVND } from '../../utils/format';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// HN5-1086: Yêu cầu nhân viên hỗ trợ (Modal biểu mẫu gửi yêu cầu & tạo phiếu hội thoại chờ)
export default function SupportHandoffModal() {
  const { user } = useAuth();
  const {
    handoffModalOpen,
    handoffPrefill,
    closeHandoffModal,
    submitSupportRequest,
    activeProduct,
    activeVariant,
    messages,
    isMockMode,
  } = useChatbot();

  const [customerName, setCustomerName] = useState('');
  const [contact, setContact] = useState('');
  const [topic, setTopic] = useState('TU_VAN_SIZE');
  const [priority, setPriority] = useState('BINH_THUONG');
  const [note, setNote] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdTicket, setCreatedTicket] = useState(null);

  useEffect(() => {
    if (!handoffModalOpen) return;
    setCustomerName(user?.hoten || '');
    setContact(user?.sodienthoai || user?.email || '');
    setTopic(handoffPrefill?.topic || 'TU_VAN_SIZE');
    setPriority(handoffPrefill?.priority || 'BINH_THUONG');

    const lastUserMessage = [...messages]
      .reverse()
      .find((m) => m.sender === 'USER')?.text;

    const defaultNote =
      handoffPrefill?.note ||
      (lastUserMessage
        ? `Mình cần nhân viên tư vấn thêm: "${lastUserMessage}"`
        : activeProduct
        ? `Cần nhân viên hỗ trợ sản phẩm ${activeProduct.name} (${activeVariant?.sku || activeProduct.id}).`
        : '');

    setNote(defaultNote);
    setFieldErrors({});
    setSubmitError('');
    setCreatedTicket(null);
  }, [handoffModalOpen, handoffPrefill, user, activeProduct, activeVariant, messages]);

  useEffect(() => {
    if (!handoffModalOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        closeHandoffModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handoffModalOpen, submitting, closeHandoffModal]);

  if (!handoffModalOpen) return null;

  const validate = () => {
    const errs = {};
    if (!customerName.trim() || customerName.trim().length < 2) {
      errs.customerName = 'Vui lòng nhập họ và tên (tối thiểu 2 ký tự).';
    }
    const cleanedContact = contact.trim();
    if (!cleanedContact) {
      errs.contact = 'Vui lòng nhập số điện thoại hoặc email để nhân viên liên hệ lại.';
    } else {
      const compactPhone = cleanedContact.replace(/[\s.-]/g, '');
      const validPhone = VN_PHONE_REGEX.test(compactPhone);
      const validEmail = EMAIL_REGEX.test(cleanedContact);
      if (!validPhone && !validEmail) {
        errs.contact = 'Định dạng chưa hợp lệ. Nhập SĐT Việt Nam (VD: 0901234567) hoặc Email.';
      }
    }
    if (!note.trim() || note.trim().length < 8) {
      errs.note = 'Vui lòng mô tả ngắn gọn nhu cầu cần hỗ trợ (tối thiểu 8 ký tự).';
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const errs = validate();
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const res = await submitSupportRequest({
        customerName,
        contact,
        topic,
        priority,
        note,
      });
      if (!res.ok) {
        setSubmitError(res.message || 'Không thể gửi yêu cầu lúc này. Vui lòng thử lại.');
        return;
      }
      setCreatedTicket(res.ticket);
    } catch (err) {
      setSubmitError(err?.message || 'Có lỗi xảy ra khi gửi yêu cầu nhân viên hỗ trợ.');
    } finally {
      setSubmitting(false);
    }
  };

  const recentCount = messages.filter((m) => m.sender === 'USER').length;

  return (
    <div
      className="chatbot-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="handoff-modal-title"
      onClick={() => !submitting && closeHandoffModal()}
    >
      <div
        className="chatbot-modal-card white-card zoom-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="chatbot-modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className="chatbot-modal-icon">
              <Headphones size={18} />
            </span>
            <div>
              <h2 id="handoff-modal-title" className="chatbot-modal-title">
                Yêu cầu nhân viên hỗ trợ
              </h2>
              <p className="chatbot-modal-subtitle">
                Chuyển hội thoại hiện tại sang nhân viên tư vấn HACT
              </p>
            </div>
          </div>
          <button
            type="button"
            className="header-icon-btn"
            aria-label="Đóng cửa sổ yêu cầu nhân viên"
            disabled={submitting}
            onClick={closeHandoffModal}
          >
            <X size={20} />
          </button>
        </div>

        {createdTicket ? (
          <div className="chatbot-handoff-success">
            <div className="chatbot-success-icon">
              <CheckCircle2 size={32} />
            </div>
            <h3 style={{ margin: 0, fontSize: '19px' }}>
              Đã chuyển hội thoại {createdTicket.code} thành công
            </h3>
            <p style={{ margin: 0, fontSize: '14px', color: 'var(--color-muted)', textAlign: 'center' }}>
              Yêu cầu của <strong>{createdTicket.customerName}</strong> đã được đưa vào{' '}
              <strong>Danh sách hội thoại chờ</strong> của đội ngũ CSKH HACT. Thời gian phản hồi dự kiến: 2–5 phút.
            </p>

            <div className="surface-card chatbot-ticket-summary">
              <div className="kv-row">
                <span className="kv-key">Mã hội thoại</span>
                <span className="kv-val">{createdTicket.code}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Chủ đề hỗ trợ</span>
                <span className="kv-val">{createdTicket.topicLabel}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Thông tin liên hệ</span>
                <span className="kv-val">{createdTicket.contact}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Mức độ ưu tiên</span>
                <span className="kv-val">
                  {createdTicket.priority === 'GAP' ? 'Cần hỗ trợ gấp' : 'Bình thường'}
                </span>
              </div>
            </div>

            {createdTicket.isMockData && (
              <div className="chatbot-mock-banner">
                Chế độ mô phỏng Frontend: Yêu cầu đã được lưu cục bộ và hiển thị ngay tại trang quản trị{' '}
                <strong>/quan-tri/hoi-thoai</strong> để kiểm thử luồng tiếp nhận.
              </div>
            )}

            <button type="button" className="btn btn-primary btn-full" onClick={closeHandoffModal}>
              Quay lại khung chat
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="chatbot-modal-form" noValidate>
            {activeProduct && (
              <div className="chatbot-context-attach">
                <img
                  src={activeVariant?.image || activeProduct.image}
                  alt={activeProduct.name}
                  className="chatbot-context-thumb"
                />
                <div className="chatbot-context-info">
                  <strong>{activeProduct.name}</strong>
                  <span>
                    {activeVariant
                      ? `${activeVariant.sku} · ${activeVariant.color} / Size ${activeVariant.size} · ${formatVND(
                          activeVariant.price
                        )}`
                      : `Mã mẫu: ${activeProduct.id}`}
                  </span>
                  {recentCount > 0 && (
                    <span className="chatbot-context-history">
                      <MessageSquare size={12} /> Kèm {recentCount} tin nhắn gần nhất để nhân viên nắm ngữ cảnh
                    </span>
                  )}
                </div>
              </div>
            )}

            {submitError && (
              <div className="toast-banner" role="alert">
                <span>{submitError}</span>
              </div>
            )}

            <div className="form-grid-2">
              <div className="form-field">
                <label className="form-label" htmlFor="handoff-name">
                  Họ và tên *
                </label>
                <input
                  id="handoff-name"
                  type="text"
                  className="form-input"
                  placeholder="VD: Mai An"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, customerName: '' }));
                  }}
                />
                {fieldErrors.customerName && (
                  <span className="field-error-text">{fieldErrors.customerName}</span>
                )}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="handoff-contact">
                  Số điện thoại / Email *
                </label>
                <input
                  id="handoff-contact"
                  type="text"
                  className="form-input"
                  placeholder="VD: 0901234567 hoặc email@..."
                  value={contact}
                  onChange={(e) => {
                    setContact(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, contact: '' }));
                  }}
                />
                {fieldErrors.contact && (
                  <span className="field-error-text">{fieldErrors.contact}</span>
                )}
              </div>
            </div>

            <div className="form-field">
              <label className="form-label">Chủ đề cần hỗ trợ</label>
              <div className="filter-chips">
                {SUPPORT_TOPICS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={`chip-btn ${topic === item.value ? 'active' : ''}`}
                    onClick={() => setTopic(item.value)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-field">
              <label className="form-label">Mức độ ưu tiên</label>
              <div className="filter-chips">
                {SUPPORT_PRIORITIES.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    className={`chip-btn ${priority === p.value ? 'active' : ''}`}
                    onClick={() => setPriority(p.value)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="handoff-note">
                Nội dung cần nhân viên tư vấn *
              </label>
              <textarea
                id="handoff-note"
                className="form-input chatbot-textarea"
                rows={3}
                placeholder="Mô tả rõ sản phẩm, kích cỡ, màu sắc hoặc vấn đề đơn hàng bạn cần hỗ trợ..."
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, note: '' }));
                }}
              />
              {fieldErrors.note && <span className="field-error-text">{fieldErrors.note}</span>}
            </div>

            {isMockMode && (
              <p className="chatbot-mock-note">
                Lưu ý: Backend chatbot chưa chạy, biểu mẫu đang hoạt động ở chế độ dữ liệu giả lập Frontend và tự động đồng bộ vào danh sách hội thoại chờ.
              </p>
            )}

            <div className="chatbot-modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={submitting}
                onClick={closeHandoffModal}
              >
                Hủy
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <Send size={15} />
                <span>{submitting ? 'Đang chuyển hội thoại...' : 'Gửi yêu cầu nhân viên'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
