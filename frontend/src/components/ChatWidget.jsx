import React, { useEffect, useRef, useState } from 'react';
import {
  MessageCircle,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  Ruler,
  Send,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useChatbot } from '../context/ChatbotContext';
import { PRODUCT_QUESTION_TEMPLATES } from '../data/chatbotMockData';
import ChatbotPausedNotice from './chatbot/ChatbotPausedNotice';
import HandoffButton from './chatbot/HandoffButton';
import SizeFinderPanel from './chatbot/SizeFinderPanel';
import SupportHandoffModal from './chatbot/SupportHandoffModal';

function renderLines(text) {
  return String(text || '')
    .split('\n')
    .map((line, idx) => {
      const parts = line.split(/(\*\*[^*]+\*\*)/g);
      return (
        <span key={idx} className="chat-line">
          {parts.map((part, pIdx) =>
            part.startsWith('**') && part.endsWith('**') ? (
              <strong key={pIdx}>{part.slice(2, -2)}</strong>
            ) : (
              <React.Fragment key={pIdx}>{part}</React.Fragment>
            )
          )}
        </span>
      );
    });
}

// HN5-1214, HN5-1090, HN5-1091, HN5-1203, HN5-1086, HN5-1218:
// Widget chat nổi dùng chung toàn cửa hàng (đồng bộ hoàn toàn với ChatbotContext)
export default function ChatWidget() {
  const { chatOpen, setChatOpen } = useStore();
  const {
    chatbotEnabled,
    isMockMode,
    refreshChatbotStatus,
    toggleMockChatbotStatus,
    activeProduct,
    activeVariant,
    messages,
    convStatus,
    sendingMessage,
    chatError,
    sendProductQuestion,
    appendSizeRecommendationToChat,
    resetCustomerChat,
  } = useChatbot();

  const [input, setInput] = useState('');
  const [inputErr, setInputErr] = useState('');
  const [showSizeTool, setShowSizeTool] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    if (!chatOpen) return;
    refreshChatbotStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatOpen]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, chatOpen, sendingMessage, showSizeTool]);

  const handleSend = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) {
      setInputErr('Vui lòng nhập nội dung câu hỏi.');
      return;
    }
    setInputErr('');
    setInput('');
    await sendProductQuestion(text);
  };

  const isAiPausedBlocked = !chatbotEnabled && convStatus === 'AI_DANG_XU_LY';

  return (
    <>
      {chatOpen && (
        <div className="chat-widget zoom-pop" role="region" aria-label="Hộp chat Trợ lý HACT">
          <div className="chat-widget-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MessageCircle size={18} />
              <div>
                <strong style={{ display: 'block', lineHeight: 1.2 }}>Trợ lý HACT</strong>
                <span style={{ fontSize: '11px', opacity: 0.8 }}>
                  {!chatbotEnabled
                    ? 'Đang tạm dừng'
                    : convStatus === 'CHO_NHAN_VIEN'
                    ? 'Đang chờ nhân viên'
                    : convStatus === 'NHAN_VIEN_DANG_XU_LY'
                    ? 'Nhân viên đang hỗ trợ'
                    : 'Trực tuyến · Hỏi sản phẩm & Size'}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
              {isMockMode && (
                <button
                  type="button"
                  className="header-icon-btn"
                  style={{ color: '#fff', minWidth: '32px', minHeight: '32px', padding: '0 6px' }}
                  title={
                    chatbotEnabled
                      ? 'Mô phỏng trạng thái Chatbot tạm dừng (HN5-1218)'
                      : 'Bật lại Chatbot mô phỏng'
                  }
                  onClick={() => toggleMockChatbotStatus(!chatbotEnabled)}
                >
                  {chatbotEnabled ? <PauseCircle size={16} /> : <PlayCircle size={16} />}
                </button>
              )}
              <button
                type="button"
                className="header-icon-btn"
                style={{ color: '#fff', minWidth: '32px', minHeight: '32px', padding: '0 6px' }}
                title="Làm mới hội thoại"
                onClick={resetCustomerChat}
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                className="header-icon-btn"
                style={{ color: '#fff', minWidth: '32px', minHeight: '32px', padding: '0 6px' }}
                onClick={() => setChatOpen(false)}
                aria-label="Đóng hộp chat"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {activeProduct && (
            <div className="chat-widget-product-bar">
              <span>
                Đang hỏi về: <strong>{activeProduct.name}</strong>
                {activeVariant ? ` (${activeVariant.color}/${activeVariant.size})` : ''}
              </span>
            </div>
          )}

          {isAiPausedBlocked ? (
            <div className="chat-widget-offline">
              <ChatbotPausedNotice compact />
            </div>
          ) : showSizeTool ? (
            <div className="chat-widget-size-body">
              <div className="chat-widget-size-top">
                <span style={{ fontSize: '13px', fontWeight: 700 }}>Công cụ tìm kích cỡ</span>
                <button
                  type="button"
                  className="link-inline-btn"
                  onClick={() => setShowSizeTool(false)}
                >
                  Quay lại chat
                </button>
              </div>
              <SizeFinderPanel
                product={activeProduct}
                compact
                onSendResultToChat={(qText, rec) => {
                  appendSizeRecommendationToChat(qText, rec, activeProduct);
                  setShowSizeTool(false);
                }}
              />
            </div>
          ) : (
            <>
              <div className="chat-widget-messages" ref={listRef}>
                {messages.map((m) => {
                  if (m.sender === 'SYSTEM') {
                    return (
                      <div key={m.id} className="chat-system-pill">
                        {m.text}
                      </div>
                    );
                  }
                  const isUser = m.sender === 'USER';
                  const isStaff = m.sender === 'STAFF';
                  return (
                    <div
                      key={m.id}
                      className={`chat-bubble ${
                        isUser
                          ? 'chat-bubble--user'
                          : isStaff
                          ? 'chat-bubble--staff'
                          : 'chat-bubble--bot'
                      }`}
                    >
                      <div className="chat-bubble-text">{renderLines(m.text)}</div>
                      {m.suggestHandoff && convStatus === 'AI_DANG_XU_LY' && (
                        <div className="chat-bubble-actions">
                          <HandoffButton variant="outline" size="sm" label="Chuyển nhân viên" />
                        </div>
                      )}
                    </div>
                  );
                })}

                {sendingMessage && (
                  <div className="chat-bubble chat-bubble--bot chat-typing-bubble">
                    <span className="chat-typing-dots" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </span>
                    <span>Đang trả lời...</span>
                  </div>
                )}
              </div>

              {/* Câu hỏi gợi ý nhanh trong widget */}
              <div className="chat-widget-quick-chips">
                {PRODUCT_QUESTION_TEMPLATES.slice(0, 3).map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className="chat-mini-chip"
                    disabled={sendingMessage}
                    onClick={() =>
                      sendProductQuestion(tpl.buildQuestion(activeProduct, activeVariant))
                    }
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>

              <div className="chat-widget-actions chat-widget-actions--between">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowSizeTool(true)}
                >
                  <Ruler size={14} />
                  <span>Tìm size</span>
                </button>
                <HandoffButton variant="secondary" size="sm" label="Chuyển nhân viên" />
              </div>

              {(inputErr || chatError) && (
                <div className="chat-widget-inline-err">{inputErr || chatError}</div>
              )}

              <form className="chat-widget-form" onSubmit={handleSend}>
                <input
                  type="text"
                  className="form-input"
                  style={{ minHeight: '40px' }}
                  placeholder="Hỏi giá, size, tồn kho..."
                  value={input}
                  disabled={sendingMessage}
                  onChange={(e) => {
                    setInput(e.target.value);
                    if (inputErr) setInputErr('');
                  }}
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={sendingMessage}
                  aria-label="Gửi tin nhắn"
                >
                  <Send size={15} />
                </button>
              </form>
            </>
          )}
        </div>
      )}

      {/* HN5-1086: Modal yêu cầu nhân viên hỗ trợ (render toàn cục 1 lần duy nhất) */}
      <SupportHandoffModal />
    </>
  );
}
