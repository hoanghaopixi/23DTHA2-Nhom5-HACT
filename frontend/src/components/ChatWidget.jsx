import React, { useEffect, useRef, useState } from 'react';
import { Headphones, MessageCircle, Send, X } from 'lucide-react';
import { apiChatbotAsk, apiChatbotHandoff, apiChatbotStatus } from '../services/api';
import { useStore } from '../context/StoreContext';

export default function ChatWidget() {
  const { chatOpen, setChatOpen } = useStore();
  const [enabled, setEnabled] = useState(true);
  const [convId, setConvId] = useState(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'BOT',
      text: 'Xin chào! Bạn cần hỏi giá, tồn kho mẫu nào, bảng size hay chính sách đổi trả?',
    },
  ]);
  const listRef = useRef(null);

  useEffect(() => {
    if (!chatOpen) return;
    apiChatbotStatus()
      .then((res) => setEnabled(Boolean(res.dangBat)))
      .catch(() => {});
  }, [chatOpen]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, chatOpen]);

  const handleSend = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setMessages((prev) => [...prev, { sender: 'USER', text }]);
    setInput('');
    try {
      setSending(true);
      const res = await apiChatbotAsk(text, convId);
      setConvId(res.mahoithoai);
      setMessages((prev) => [...prev, { sender: 'BOT', text: res.traLoi }]);
    } catch (err) {
      setMessages((prev) => [...prev, { sender: 'BOT', text: err.message }]);
    } finally {
      setSending(false);
    }
  };

  const handleHandoff = async () => {
    try {
      const res = await apiChatbotHandoff(convId);
      if (res.mahoithoai) setConvId(res.mahoithoai);
      setMessages((prev) => [...prev, { sender: 'BOT', text: res.message }]);
    } catch (err) {
      setMessages((prev) => [...prev, { sender: 'BOT', text: err.message }]);
    }
  };

  if (!chatOpen) return null;

  return (
    <div className="chat-widget zoom-pop">
      <div className="chat-widget-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <MessageCircle size={18} />
          <strong>Trợ lý HACT</strong>
        </div>
        <button
          type="button"
          className="header-icon-btn"
          style={{ color: '#fff', minWidth: '32px', minHeight: '32px' }}
          onClick={() => setChatOpen(false)}
          aria-label="Đóng hộp chat"
        >
          <X size={18} />
        </button>
      </div>

      {!enabled ? (
        <div className="chat-widget-offline">
          <p style={{ margin: 0, fontWeight: 700 }}>Trợ lý tự động đang tạm dừng</p>
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-muted)' }}>
            Vui lòng liên hệ nhân viên qua hotline 0989 491 137 hoặc bấm chuyển nhân viên bên dưới.
          </p>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleHandoff}>
            <Headphones size={16} />
            <span>Gửi yêu cầu cho nhân viên</span>
          </button>
        </div>
      ) : (
        <>
          <div className="chat-widget-messages" ref={listRef}>
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`chat-bubble ${m.sender === 'USER' ? 'chat-bubble--user' : 'chat-bubble--bot'}`}
              >
                {m.text}
              </div>
            ))}
          </div>

          <div className="chat-widget-actions">
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleHandoff}>
              <Headphones size={14} />
              <span>Chuyển nhân viên</span>
            </button>
          </div>

          <form className="chat-widget-form" onSubmit={handleSend}>
            <input
              type="text"
              className="form-input"
              style={{ minHeight: '40px' }}
              placeholder="Hỏi giá, size, tồn kho..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={sending}>
              <Send size={15} />
            </button>
          </form>
        </>
      )}
    </div>
  );
}
