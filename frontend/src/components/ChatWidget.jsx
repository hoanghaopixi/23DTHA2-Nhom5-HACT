import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  MessageCircle,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useChatbot } from '../context/ChatbotContext';
import { PRODUCT_QUESTION_TEMPLATES } from '../utils/chatbotSizeEngine';
import { formatVND } from '../utils/format';
import ChatbotPausedNotice from './chatbot/ChatbotPausedNotice';
import HandoffButton from './chatbot/HandoffButton';
import SizeFinderPanel from './chatbot/SizeFinderPanel';
import SupportHandoffModal from './chatbot/SupportHandoffModal';

function renderInlineSegments(text, keyPrefix, catalog, close) {
  return String(text || '').split(/(\[[^\]]+\]\(\/san-pham\/[A-Za-z0-9_-]+\)|\b(?:SM|AT|QU|VA)\d{2}\b)/gi).map((part, idx) => {
    const link = part.match(/^\[([^\]]+)\]\(\/san-pham\/([A-Za-z0-9_-]+)\)$/i);
    const code = catalog.get((link?.[2] || part).toUpperCase());
    const label = link?.[1] || part;
    return code ? <Link key={`${keyPrefix}-${idx}`} to={`/san-pham/${code}`} onClick={close} className="chat-inline-product-link">{label}</Link> : label;
  });
}

function renderLines(text, catalog, close) {
  return String(text || '')
    .split('\n')
    .map((line, idx) => {
      const parts = line.split(/(\*\*[^*]+\*\*)/g);
      return (
        <span key={idx} className="chat-line">
          {parts.map((part, pIdx) =>
            part.startsWith('**') && part.endsWith('**') ? (
              <strong key={pIdx}>{renderInlineSegments(part.slice(2, -2), `${idx}-${pIdx}`, catalog, close)}</strong>
            ) : (
              renderInlineSegments(part, `${idx}-${pIdx}`, catalog, close)
            )
          )}
        </span>
      );
    });
}

// HN5-1088, HN5-1089, HN5-1093, HN5-1213, HN5-1216, HN5-1218: Icon nổi & Widget chat Trợ lý HACT kèm thẻ sản phẩm bấm mở trực tiếp
export default function ChatWidget() {
  const { chatOpen, setChatOpen, products } = useStore();
  const {
    chatbotEnabled,
    chatbotMeta,
    refreshChatbotStatus,
    syncActiveConversation,
    currentConvId,
    activeProduct,
    activeVariant,
    messages,
    convStatus,
    sendingMessage,
    chatError,
    unreadCount,
    markChatRead,
    sendProductQuestion,
    appendSizeRecommendationToChat,
    resetCustomerChat,
  } = useChatbot();

  const [input, setInput] = useState('');
  const [inputErr, setInputErr] = useState('');
  const [showSizeTool, setShowSizeTool] = useState(false);
  const [prompt, setPrompt] = useState('');
  const inputRef = useRef(null);
  const catalog = new Map((products || []).map((p) => [String(p.id).toUpperCase(), p.id]));
  for (const m of messages) for (const p of m.recommendedProducts || []) catalog.set(p.id.toUpperCase(), p.id);
  const close = () => setChatOpen(false);
  const initial = !currentConvId && messages.length === 1 && String(messages[0].id).startsWith('welcome-');
  const closed = convStatus === 'DA_DONG';
  const status = convStatus === 'CHO_NHAN_VIEN' ? 'Đang chờ nhân viên' : convStatus === 'NHAN_VIEN_DANG_XU_LY' ? 'Nhân viên đang hỗ trợ' : closed ? 'Hội thoại đã đóng' : chatbotEnabled ? 'Trợ lý tự động' : 'Trợ lý đang tạm dừng';
  const listRef = useRef(null);

  useEffect(() => {
    if (!chatOpen) return;
    markChatRead();
    refreshChatbotStatus();
    if (currentConvId) {
      syncActiveConversation(currentConvId);
    }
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
    const response = await sendProductQuestion(text);
    if (!response.ok) setInput(text);
    else setPrompt('');
  };

  const isAiPausedBlocked = !chatbotEnabled && convStatus === 'AI_DANG_XU_LY';

  return (
    <>
      {!chatOpen ? (
        <button
          type="button"
          className={`chat-fab-launcher zoom-pop ${isAiPausedBlocked ? 'chat-fab-launcher--paused' : ''}`}
          onClick={() => setChatOpen(true)}
          aria-label={`Mở trò chuyện HACT · ${status}${unreadCount ? ` · ${unreadCount} tin chưa đọc` : ''}`}
          title={status}
        >
          <span className="chat-fab-icon-wrap" aria-hidden="true">
            <MessageCircle size={22} />
            <span className={`chat-fab-status-dot ${isAiPausedBlocked || closed ? 'paused' : 'online'}`} />
          </span>
          {unreadCount > 0 && <span className="chat-fab-badge">{unreadCount}</span>}
        </button>
      ) : (
        <div className="chat-widget zoom-pop" role="region" aria-label="Hộp chat Trợ lý HACT">
          <div className="chat-widget-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MessageCircle size={18} />
              <div>
                <strong style={{ display: 'block', lineHeight: 1.2 }}>
                  {chatbotMeta?.tenHienThi || 'Trợ lý HACT'}
                </strong>
                <span style={{ fontSize: '11px', opacity: 0.85 }}>
                  {status}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
              <button
                type="button"
                className="header-icon-btn"
                style={{ color: '#fff', minWidth: '32px', minHeight: '32px', padding: '0 6px' }}
                title="Bắt đầu hội thoại mới"
                disabled={sendingMessage}
                onClick={() => { resetCustomerChat(); setInput(''); setPrompt(''); setInputErr(''); setShowSizeTool(false); }}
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
                Đang xem: <strong>{activeProduct.name}</strong>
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
                onSendResultToChat={async (qText, rec) => {
                  setShowSizeTool(false);
                  await appendSizeRecommendationToChat(qText, rec, activeProduct);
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
                  const hasCards = Array.isArray(m.recommendedProducts) && m.recommendedProducts.length > 0;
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
                      {isStaff && (
                        <div style={{ fontSize: '11px', fontWeight: 700, marginBottom: '2px', opacity: 0.85 }}>
                          Nhân viên HACT
                        </div>
                      )}
                      <div className="chat-bubble-text">{renderLines(m.text, catalog, close)}</div>

                      {hasCards && (
                        <div className="chat-product-list" aria-label="Sản phẩm gợi ý">
                          {m.recommendedProducts.map((item) => (
                            <Link
                              key={item.id}
                              onClick={close}
                              to={item.url || `/san-pham/${item.id}`}
                              className="chat-product-card"
                            >
                              {item.image && <img src={item.image} alt="" loading="lazy" className="chat-product-card-img" />}
                              <div className="chat-product-card-info">
                                <strong className="chat-product-card-title">
                                  {item.name}{' '}
                                  <span className="chat-product-card-code">({item.id})</span>
                                </strong>
                                <div className="chat-product-card-meta">
                                  <span>{item.price ? formatVND(item.price) : 'Xem chi tiết'}</span>
                                  <span className={item.stock > 0 ? 'in-stock' : 'out-stock'}>
                                    {item.stock == null ? 'Xem tồn kho' : item.stock > 0 ? `Còn ${item.stock}` : 'Hết hàng'}
                                  </span>
                                </div>
                              </div>
                              <span className="chat-product-card-cta">
                                Xem <ArrowRight size={13} />
                              </span>
                            </Link>
                          ))}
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
                    <span>Đang tìm thông tin phù hợp...</span>
                  </div>
                )}
              </div>

              {initial && chatbotEnabled && convStatus === 'AI_DANG_XU_LY' && (
                <div className="chat-widget-quick-chips">
                  {PRODUCT_QUESTION_TEMPLATES.map((tpl) => (
                    <button key={tpl.id} type="button" className="chat-mini-chip" onClick={() => {
                      if (tpl.id === 'size') { setShowSizeTool(true); return; }
                      setPrompt(tpl.prompt);
                      if (tpl.id === 'stock' && activeProduct && !input) setInput(`Giá và tồn kho của ${activeProduct.name} (${activeProduct.id})?`);
                      if (tpl.id === 'order' && !input) setInput('Tra cứu đơn hàng ');
                      inputRef.current?.focus();
                    }}>{tpl.label}</button>
                  ))}
                </div>
              )}
              {!closed && <div className="chat-widget-actions"><HandoffButton variant="secondary" size="sm" label="Chuyển nhân viên" /></div>}

              {(inputErr || chatError) && (
                <div className="chat-widget-inline-err">{inputErr || chatError}</div>
              )}

              {!closed && <form className="chat-widget-form" onSubmit={handleSend}>
                <input
                  type="text"
                  className="form-input"
                  style={{ minHeight: '40px' }}
                  ref={inputRef}
                  aria-label="Tin nhắn của bạn"
                  placeholder={prompt || "Nhập tin nhắn…"}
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
              </form>}
            </>
          )}
        </div>
      )}

      <SupportHandoffModal />
    </>
  );
}
