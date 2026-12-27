import React from 'react';
import { PauseCircle, Phone, RefreshCw } from 'lucide-react';
import { useChatbot } from '../../context/ChatbotContext';
import HandoffButton from './HandoffButton';

// HN5-1218: Thông báo trạng thái Trợ lý AI tạm dừng (dữ liệu từ bảng cauhinhhethong)
export default function ChatbotPausedNotice({ compact = false, onRequestHandoff }) {
  const {
    pausedInfo,
    statusLoading,
    statusError,
    refreshChatbotStatus,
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
          </div>
          <h3 className="chatbot-paused-title">Trợ lý tự động HACT tạm ngưng phản hồi</h3>
        </div>
      </div>

      <p className="chatbot-paused-desc">{pausedInfo.defaultPauseReason}</p>

      {pausedInfo.hotline && <p><Phone size={15} /> Hotline: {pausedInfo.hotline}</p>}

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
      </div>
    </div>
  );
}
