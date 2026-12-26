import React from 'react';
import { Clock, Mail, PauseCircle, Phone, RefreshCw } from 'lucide-react';
import { useChatbot } from '../../context/ChatbotContext';
import HandoffButton from './HandoffButton';

// HN5-1218: Tạo thông báo chatbot tạm dừng (dùng chung cho ChatWidget nổi & khung chat trang sản phẩm)
export default function ChatbotPausedNotice({ compact = false, onRequestHandoff }) {
  const {
    pausedInfo,
    statusLoading,
    statusError,
    isMockMode,
    refreshChatbotStatus,
    toggleMockChatbotStatus,
  } = useChatbot();

  return (
    <div
      className={`chatbot-paused-card zoom-pop ${compact ? 'chatbot-paused-card--compact' : ''}`}
      role="status"
      aria-live="polite"
    >
      <div className="chatbot-paused-head">
        <div className="chatbot-paused-icon" aria-hidden="true">
          <PauseCircle size={compact ? 22 : 26} />
        </div>
        <div className="chatbot-paused-title-wrap">
          <div className="chatbot-paused-badges">
            <span className="status-pill chatbot-paused-pill">Chatbot AI đang tạm dừng</span>
            {isMockMode && (
              <span className="chatbot-mock-tag">Mô phỏng Frontend</span>
            )}
          </div>
          <h3 className="chatbot-paused-title">Trợ lý tự động HACT tạm ngưng phản hồi</h3>
        </div>
      </div>

      <p className="chatbot-paused-desc">{pausedInfo.defaultPauseReason}</p>

      <div className="chatbot-paused-meta">
        <div className="chatbot-paused-meta-item">
          <Clock size={15} />
          <span>{pausedInfo.estimatedResume} · Giờ hỗ trợ: {pausedInfo.workingHours}</span>
        </div>
        <div className="chatbot-paused-meta-item">
          <Phone size={15} />
          <span>
            Hotline: <strong>{pausedInfo.hotline}</strong>
          </span>
        </div>
        <div className="chatbot-paused-meta-item">
          <Mail size={15} />
          <span>
            Email CSKH: <strong>{pausedInfo.email}</strong>
          </span>
        </div>
      </div>

      {statusError && (
        <div className="field-error-text" role="alert">
          {statusError}
        </div>
      )}

      <div className="chatbot-paused-actions">
        <HandoffButton
          variant="primary"
          size={compact ? 'sm' : 'md'}
          fullWidth={compact}
          label="Yêu cầu nhân viên hỗ trợ"
          prefill={{
            topic: 'KHAC',
            note: 'Chatbot AI đang tạm dừng, khách cần nhân viên hỗ trợ trực tiếp.',
          }}
          onTriggered={onRequestHandoff}
        />

        <button
          type="button"
          className={`btn btn-secondary ${compact ? 'btn-sm btn-full' : ''}`}
          disabled={statusLoading}
          onClick={refreshChatbotStatus}
        >
          <RefreshCw size={15} className={statusLoading ? 'chatbot-spin' : ''} />
          <span>{statusLoading ? 'Đang kiểm tra...' : 'Kiểm tra lại trạng thái'}</span>
        </button>

        {isMockMode && (
          <button
            type="button"
            className="link-inline-btn"
            onClick={() => toggleMockChatbotStatus(true)}
          >
            Bật lại Chatbot (Demo Frontend)
          </button>
        )}
      </div>
    </div>
  );
}
