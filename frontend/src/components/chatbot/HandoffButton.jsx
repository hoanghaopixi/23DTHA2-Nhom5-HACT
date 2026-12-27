import React from 'react';
import { CheckCircle2, Clock, Headphones } from 'lucide-react';
import { useChatbot } from '../../context/ChatbotContext';

// HN5-1203: Tạo nút chuyển hội thoại (tái sử dụng cho khung chat trang sản phẩm, widget nổi và thông báo tạm dừng)
export default function HandoffButton({
  variant = 'secondary', // 'primary' | 'secondary' | 'outline'
  size = 'sm', // 'sm' | 'md'
  fullWidth = false,
  label = 'Chuyển nhân viên hỗ trợ',
  prefill,
  className = '',
  onTriggered,
}) {
  const { convStatus, handoffTicket, openHandoffModal, cancelWaitingRequest } = useChatbot();

  const variantClass =
    variant === 'primary'
      ? 'btn-primary'
      : variant === 'outline'
      ? 'btn-outline-danger'
      : 'btn-secondary';

  const sizeClass = size === 'sm' ? 'btn-sm' : '';
  const widthClass = fullWidth ? 'btn-full' : '';

  if (convStatus === 'CHO_NHAN_VIEN') {
    return (
      <div className={`handoff-status-group ${fullWidth ? 'handoff-status-group--full' : ''}`}>
        <span
          className="status-pill handoff-pill--waiting"
          title="Hội thoại đã nằm trong danh sách chờ nhân viên tiếp nhận"
        >
          <Clock size={14} />
          <span>
            Đang chờ nhân viên{handoffTicket?.code ? ` (${handoffTicket.code})` : ''}
          </span>
        </span>
        <button
          type="button"
          className="link-inline-btn"
          onClick={cancelWaitingRequest}
        >
          Bắt đầu hội thoại mới
        </button>
      </div>
    );
  }

  if (convStatus === 'NHAN_VIEN_DANG_XU_LY') {
    return (
      <span className="status-pill handoff-pill--active">
        <CheckCircle2 size={14} />
        <span>Nhân viên đang hỗ trợ</span>
      </span>
    );
  }

  return (
    <button
      type="button"
      className={`btn ${variantClass} ${sizeClass} ${widthClass} ${className}`.trim()}
      onClick={() => {
        openHandoffModal(prefill);
        if (onTriggered) onTriggered();
      }}
      aria-label={label}
    >
      <Headphones size={size === 'sm' ? 15 : 17} />
      <span>{label}</span>
    </button>
  );
}
