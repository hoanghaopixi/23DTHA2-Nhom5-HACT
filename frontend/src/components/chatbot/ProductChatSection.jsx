import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Bot,
  MessageCircle,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  Ruler,
  Send,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useChatbot } from '../../context/ChatbotContext';
import { PRODUCT_QUESTION_TEMPLATES } from '../../data/chatbotMockData';
import { formatVND } from '../../utils/format';
import ChatbotPausedNotice from './ChatbotPausedNotice';
import HandoffButton from './HandoffButton';
import SizeFinderPanel from './SizeFinderPanel';

function formatMessageTime(iso) {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
}

function renderFormattedText(text) {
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

// HN5-1214 & HN5-1090: Tạo giao diện chat trên trang sản phẩm & gửi câu hỏi về sản phẩm
export default function ProductChatSection({
  sectionRef,
  product,
  currentVariant,
  onApplyRecommendedSize,
}) {
  const {
    chatbotEnabled,
    isMockMode,
    toggleMockChatbotStatus,
    messages,
    convStatus,
    sendingMessage,
    chatError,
    setChatError,
    sendProductQuestion,
    appendSizeRecommendationToChat,
    resetCustomerChat,
    openHandoffModal,
    closeHandoffModal,
  } = useChatbot();

  const [searchParams] = useSearchParams();
  const taskParam = (searchParams.get('task') || '').toUpperCase();

  const [activeTab, setActiveTab] = useState('qa'); // 'qa' | 'size'
  const [highlightHandoff, setHighlightHandoff] = useState(false);
  const [questionInput, setQuestionInput] = useState('');
  const [inputError, setInputError] = useState('');
  const messagesListRef = useRef(null);
  const questionInputRef = useRef(null);
  const appliedTaskRef = useRef('');

  // Hỗ trợ mở thẳng trạng thái kiểm thử tương ứng theo mã task (?task=HN5-xxxx)
  useEffect(() => {
    if (!taskParam || appliedTaskRef.current === taskParam) return;
    appliedTaskRef.current = taskParam;
    setHighlightHandoff(false);

    if (taskParam === 'HN5-1218') {
      closeHandoffModal();
      toggleMockChatbotStatus(false);
    } else if (taskParam === 'HN5-1091') {
      closeHandoffModal();
      toggleMockChatbotStatus(true);
      setActiveTab('size');
    } else if (taskParam === 'HN5-1086') {
      toggleMockChatbotStatus(true);
      setActiveTab('qa');
      openHandoffModal({
        topic: 'TU_VAN_SIZE',
        note: `Khách cần nhân viên hỗ trợ tư vấn sản phẩm ${product.name} (${currentVariant?.sku || product.id}).`,
      });
    } else if (taskParam === 'HN5-1203') {
      closeHandoffModal();
      toggleMockChatbotStatus(true);
      setActiveTab('qa');
      setHighlightHandoff(true);
    } else if (taskParam === 'HN5-1090' || taskParam === 'HN5-1214') {
      closeHandoffModal();
      toggleMockChatbotStatus(true);
      setActiveTab('qa');
    }

    const timer = window.setTimeout(() => {
      sectionRef?.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (taskParam === 'HN5-1090') {
        questionInputRef.current?.focus();
      }
    }, 150);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskParam]);

  useEffect(() => {
    if (messagesListRef.current) {
      messagesListRef.current.scrollTop = messagesListRef.current.scrollHeight;
    }
  }, [messages, sendingMessage, chatbotEnabled, activeTab]);

  const handleSubmitQuestion = async (e) => {
    e.preventDefault();
    const cleaned = questionInput.trim();
    if (!cleaned) {
      setInputError('Vui lòng nhập câu hỏi về sản phẩm trước khi gửi.');
      return;
    }
    if (cleaned.length > 400) {
      setInputError('Câu hỏi tối đa 400 ký tự.');
      return;
    }
    setInputError('');
    setQuestionInput('');
    await sendProductQuestion(cleaned, { product, variant: currentVariant });
  };

  const handleQuickQuestion = async (template) => {
    const q = template.buildQuestion(product, currentVariant);
    setActiveTab('qa');
    setInputError('');
    await sendProductQuestion(q, { product, variant: currentVariant });
  };

  const handleSendSizeToChat = (queryText, rec) => {
    appendSizeRecommendationToChat(queryText, rec, product);
    setActiveTab('qa');
  };

  const isAiBlockedByPause = !chatbotEnabled && convStatus === 'AI_DANG_XU_LY';

  return (
    <section
      ref={sectionRef}
      id="tro-ly-san-pham"
      className="product-chat-section"
      aria-label="Trợ lý HACT tư vấn sản phẩm"
    >
      <div className="product-chat-header">
        <div>
          <p className="eyebrow-crimson">TRỢ LÝ AI &amp; HỖ TRỢ TRỰC TIẾP</p>
          <h2 className="product-chat-heading">Hỏi đáp &amp; Tư vấn kích cỡ sản phẩm</h2>
        </div>

        <div className="product-chat-header-controls">
          <span
            className="status-pill"
            style={
              chatbotEnabled
                ? { backgroundColor: '#eef6ef', color: '#1b5e20' }
                : { backgroundColor: 'var(--color-selected)', color: 'var(--color-primary)' }
            }
          >
            {chatbotEnabled ? 'Trợ lý AI đang hoạt động' : 'Chatbot đang tạm dừng'}
          </span>

          {isMockMode && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              title="Dùng để kiểm thử giao diện thông báo chatbot tạm dừng (HN5-1218) ở chế độ Frontend mock"
              onClick={() => toggleMockChatbotStatus(!chatbotEnabled)}
            >
              {chatbotEnabled ? <PauseCircle size={15} /> : <PlayCircle size={15} />}
              <span>{chatbotEnabled ? 'Thử trạng thái tạm dừng' : 'Bật lại AI (Mock)'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="product-chat-grid">
        {/* Cột trái: Ngữ cảnh sản phẩm đang xem + tab Hỏi đáp / Tìm size + Câu hỏi nhanh */}
        <aside className="white-card product-chat-sidebar">
          <div className="product-chat-context-card">
            <img
              src={currentVariant?.image || product.image}
              alt={product.name}
              className="product-chat-context-img"
            />
            <div className="product-chat-context-meta">
              <span className="product-chat-context-cat">{product.categoryName}</span>
              <strong className="product-chat-context-name">{product.name}</strong>
              <span className="product-chat-context-price">
                {formatVND(currentVariant?.price)}
              </span>
              <span className="product-chat-context-sku">
                {currentVariant
                  ? `${currentVariant.color} / Size ${currentVariant.size} · ${
                      currentVariant.stock > 0 ? `Còn ${currentVariant.stock}` : 'Hết hàng'
                    }`
                  : product.id}
              </span>
            </div>
          </div>

          <div className="product-chat-mode-tabs" role="tablist" aria-label="Chế độ trợ lý">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'qa'}
              className={`chip-btn ${activeTab === 'qa' ? 'active' : ''}`}
              onClick={() => setActiveTab('qa')}
            >
              <MessageCircle size={15} />
              <span>Hỏi sản phẩm</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'size'}
              className={`chip-btn ${activeTab === 'size' ? 'active' : ''}`}
              onClick={() => setActiveTab('size')}
            >
              <Ruler size={15} />
              <span>Tìm kích cỡ</span>
            </button>
          </div>

          {activeTab === 'qa' ? (
            <div className="product-chat-quick-wrap">
              <div className="product-chat-quick-title">
                <Sparkles size={14} color="var(--color-primary)" />
                <span>Câu hỏi gợi ý cho mẫu này</span>
              </div>
              <div className="product-chat-quick-list">
                {PRODUCT_QUESTION_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className="product-chat-quick-btn"
                    disabled={sendingMessage || isAiBlockedByPause}
                    onClick={() => handleQuickQuestion(tpl)}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <SizeFinderPanel
              product={product}
              onApplyRecommendedSize={onApplyRecommendedSize}
              onSendResultToChat={handleSendSizeToChat}
            />
          )}

          <div className="product-chat-handoff-box">
            <p className="product-chat-handoff-hint">
              Cần đo thực tế sản phẩm, kiểm tra lịch về hàng hoặc hỗ trợ đơn gấp?
            </p>
            <HandoffButton
              variant="outline"
              size="sm"
              fullWidth
              className={highlightHandoff ? 'handoff-btn--highlight' : ''}
              label="Chuyển hội thoại cho nhân viên"
              prefill={{
                topic: 'TON_KHO_MAU_SAC',
                note: `Khách đang xem ${product.name} (${currentVariant?.sku || product.id}) và cần nhân viên hỗ trợ trực tiếp.`,
              }}
            />
          </div>
        </aside>

        {/* Cột phải: Khung hội thoại trực tiếp trên trang sản phẩm */}
        <div className="white-card product-chat-stream-card">
          <div className="product-chat-stream-top">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span className="product-chat-avatar">
                {convStatus === 'NHAN_VIEN_DANG_XU_LY' ? (
                  <UserCheck size={17} />
                ) : (
                  <Bot size={17} />
                )}
              </span>
              <div>
                <strong style={{ fontSize: '15px', display: 'block' }}>
                  {convStatus === 'NHAN_VIEN_DANG_XU_LY'
                    ? 'Nhân viên CSKH HACT'
                    : 'Trợ lý HACT'}
                </strong>
                <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                  {convStatus === 'CHO_NHAN_VIEN'
                    ? 'Hội thoại đang chờ nhân viên tiếp nhận'
                    : convStatus === 'NHAN_VIEN_DANG_XU_LY'
                    ? 'Đang trò chuyện trực tiếp cùng nhân viên'
                    : isMockMode
                    ? 'Chế độ mô phỏng Frontend (Dữ liệu sản phẩm thực + Mock AI)'
                    : 'Đang kết nối máy chủ Chatbot AI'}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <HandoffButton
                variant="secondary"
                size="sm"
                className={highlightHandoff ? 'handoff-btn--highlight' : ''}
                label="Chuyển nhân viên"
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                title="Làm mới cuộc trò chuyện"
                onClick={resetCustomerChat}
              >
                <RotateCcw size={14} />
                <span>Làm mới</span>
              </button>
            </div>
          </div>

          {/* HN5-1218: Thông báo khi Chatbot AI đang tạm dừng */}
          {isAiBlockedByPause ? (
            <div className="product-chat-paused-stage">
              <ChatbotPausedNotice />
            </div>
          ) : (
            <>
              <div
                className="product-chat-messages"
                ref={messagesListRef}
                aria-live="polite"
              >
                {messages.length === 0 ? (
                  <div className="empty-state-box" style={{ padding: '32px 16px' }}>
                    <MessageCircle size={28} color="var(--color-muted)" />
                    <p style={{ margin: 0, fontWeight: 700 }}>Chưa có tin nhắn nào</p>
                    <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-muted)' }}>
                      Hãy đặt câu hỏi về {product.name} hoặc chọn câu hỏi gợi ý bên trái.
                    </p>
                  </div>
                ) : (
                  messages.map((m) => {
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
                        className={`chat-msg-row ${isUser ? 'chat-msg-row--user' : 'chat-msg-row--bot'}`}
                      >
                        <div className="chat-msg-sender">
                          {isUser
                            ? 'Bạn'
                            : isStaff
                            ? m.senderName || 'Nhân viên HACT'
                            : 'Trợ lý HACT'}
                          {m.timestamp && (
                            <span className="chat-msg-time">{formatMessageTime(m.timestamp)}</span>
                          )}
                        </div>
                        <div
                          className={`chat-bubble ${
                            isUser
                              ? 'chat-bubble--user'
                              : isStaff
                              ? 'chat-bubble--staff'
                              : 'chat-bubble--bot'
                          }`}
                        >
                          <div className="chat-bubble-text">{renderFormattedText(m.text)}</div>

                          {m.variantChips && m.variantChips.length > 0 && (
                            <div className="chat-variant-chips">
                              {m.variantChips.map((vc) => (
                                <span
                                  key={vc.sku}
                                  className={`chat-variant-chip ${
                                    vc.stock > 0 ? 'chat-variant-chip--ok' : 'chat-variant-chip--out'
                                  }`}
                                >
                                  {vc.label}: {vc.stock > 0 ? `Còn ${vc.stock}` : 'Hết'}
                                </span>
                              ))}
                            </div>
                          )}

                          {m.sizeRecommendation?.recommendedSize &&
                            onApplyRecommendedSize &&
                            product.variants?.some(
                              (v) => v.size === m.sizeRecommendation.recommendedSize
                            ) && (
                              <div className="chat-bubble-actions">
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() =>
                                    onApplyRecommendedSize(m.sizeRecommendation.recommendedSize)
                                  }
                                >
                                  Chọn Size {m.sizeRecommendation.recommendedSize} trên sản phẩm
                                </button>
                              </div>
                            )}

                          {m.suggestSizeFinder && (
                            <div className="chat-bubble-actions">
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => setActiveTab('size')}
                              >
                                <Ruler size={14} />
                                <span>Mở công cụ tìm kích cỡ</span>
                              </button>
                            </div>
                          )}

                          {m.suggestHandoff && convStatus === 'AI_DANG_XU_LY' && (
                            <div className="chat-bubble-actions">
                              <HandoffButton
                                variant="outline"
                                size="sm"
                                label="Chuyển nhân viên hỗ trợ"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}

                {sendingMessage && (
                  <div className="chat-msg-row chat-msg-row--bot">
                    <div className="chat-bubble chat-bubble--bot chat-typing-bubble">
                      <span className="chat-typing-dots" aria-hidden="true">
                        <span />
                        <span />
                        <span />
                      </span>
                      <span>Trợ lý HACT đang tra cứu thông tin sản phẩm...</span>
                    </div>
                  </div>
                )}
              </div>

              {chatError && (
                <div className="toast-banner" role="alert">
                  <span>{chatError}</span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setChatError('')}
                  >
                    Đóng
                  </button>
                </div>
              )}

              <form className="product-chat-composer" onSubmit={handleSubmitQuestion} noValidate>
                <div className="product-chat-input-wrap">
                  <input
                    ref={questionInputRef}
                    type="text"
                    className="form-input"
                    maxLength={400}
                    placeholder={
                      convStatus === 'CHO_NHAN_VIEN'
                        ? 'Bổ sung thêm thông tin cho yêu cầu đang chờ nhân viên...'
                        : `Đặt câu hỏi về ${product.name} (giá, tồn kho, chất liệu, chiều cao/cân nặng...)`
                    }
                    value={questionInput}
                    disabled={sendingMessage}
                    onChange={(e) => {
                      setQuestionInput(e.target.value);
                      if (inputError) setInputError('');
                    }}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={sendingMessage}
                    aria-label="Gửi câu hỏi về sản phẩm"
                  >
                    <Send size={16} />
                    <span>Gửi câu hỏi</span>
                  </button>
                </div>

                <div className="product-chat-composer-foot">
                  {inputError ? (
                    <span
                      className="field-error-text"
                      role="alert"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      <AlertCircle size={13} />
                      <span>{inputError}</span>
                    </span>
                  ) : (
                    <span className="product-chat-helper-text">
                      Mẹo: Bạn có thể nhắn trực tiếp số đo (VD: &ldquo;1m60 52kg mặc size nào?&rdquo;) để nhận gợi ý size ngay.
                    </span>
                  )}
                  <span className="product-chat-char-count">{questionInput.length}/400</span>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
