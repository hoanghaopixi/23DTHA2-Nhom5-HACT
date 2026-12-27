import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  apiAdminClaimConversation,
  apiAdminGetConversations,
  apiAdminReplyConversation,
  apiAdminUpdateConversationStatus,
  apiChatbotAsk,
  apiChatbotGetConversation,
  apiChatbotHandoff,
  apiChatbotStatus,
  getChatSessionId,
} from '../services/api';
import { mapServerMessageList, normalizeCards } from '../utils/chatbotHistory';
import { DEFAULT_PAUSED_INFO, SUPPORT_TOPICS } from '../utils/chatbotSizeEngine';
import { useAuth } from './AuthContext';
import { useStore } from './StoreContext';

const ChatbotContext = createContext(null);

const ACTIVE_CONV_SESSION_KEY = 'hact_active_conv_id';


function readSavedConvId(scope) {
  try {
    const raw = sessionStorage.getItem(`${ACTIVE_CONV_SESSION_KEY}:${scope}`);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

function saveActiveConvId(scope, id) {
  try {
    if (id) {
      sessionStorage.setItem(`${ACTIVE_CONV_SESSION_KEY}:${scope}`, String(id));
    } else {
      sessionStorage.removeItem(`${ACTIVE_CONV_SESSION_KEY}:${scope}`);
    }
  } catch {
    // ignore storage quota errors
  }
}

function createWelcomeMessage(product, customGreeting) {
  return {
    id: `welcome-${Date.now()}`,
    sender: 'BOT',
    text: customGreeting || (product ? `Bạn muốn biết gì về ${product.name}?` : 'Chào bạn! HACT có thể giúp gì cho bạn?'),
    recommendedProducts: [],
    timestamp: new Date().toISOString(),
  };
}

function extractPriorityFromReason(reason) {
  const txt = String(reason || '').toLowerCase();
  return txt.includes('gấp') || txt.includes('khẩn') ? 'GAP' : 'BINH_THUONG';
}

function extractTopicFromReason(reason) {
  const txt = String(reason || '').toLowerCase();
  const matched = SUPPORT_TOPICS.find((t) => txt.includes(t.label.toLowerCase()));
  if (matched) return { chuDe: matched.value, chuDeLabel: matched.label };
  if (txt.includes('size') || txt.includes('số đo') || txt.includes('kích cỡ')) {
    return { chuDe: 'TU_VAN_SIZE', chuDeLabel: 'Tư vấn kích cỡ & số đo' };
  }
  if (txt.includes('đơn') || txt.includes('thanh toán')) {
    return { chuDe: 'DON_HANG_THANH_TOAN', chuDeLabel: 'Hỗ trợ đơn hàng & thanh toán' };
  }
  if (txt.includes('kho') || txt.includes('hết hàng') || txt.includes('màu')) {
    return { chuDe: 'TON_KHO_MAU_SAC', chuDeLabel: 'Kiểm tra tồn kho & màu sắc' };
  }
  return { chuDe: 'KHAC', chuDeLabel: 'Hỗ trợ khách hàng' };
}

function normalizeServerConversation(item) {
  const id = item.mahoithoai ?? item.id ?? Date.now();
  const topicMeta = extractTopicFromReason(item.lyDoChuyen || item.lydochuyen);
  return {
    mahoithoai: id,
    maHienThi: item.maHienThi || `HT-${id}`,
    trangthai: item.trangthai || 'AI_DANG_XU_LY',
    mucDoUuTien: item.mucDoUuTien || extractPriorityFromReason(item.lyDoChuyen || item.lydochuyen),
    chuDe: item.chuDe || topicMeta.chuDe,
    chuDeLabel: item.chuDeLabel || topicMeta.chuDeLabel,
    khachHang: {
      hoten: item.tenKhachHang || item.khachHang?.hoten || 'Khách vãng lai',
      lienHe: item.lienHe || item.khachHang?.lienHe || '',
      email: item.email || item.khachHang?.email || '',
    },
    sanPham: item.sanPham || null,
    donHangLienQuan: item.donHangLienQuan || null,
    lyDoChuyen: item.lyDoChuyen || '',
    nhanVienTiepNhan: item.tenNhanVienTiepNhan || item.nhanVienTiepNhan || null,
    thoiGianTiepNhan: item.thoigiantiepnhan || item.thoiGianTiepNhan || null,
    ngayTao: item.ngaytao || item.ngayTao || new Date().toISOString(),
    ngayCapNhat: item.ngaycapnhat || item.ngayCapNhat || new Date().toISOString(),
    tinNhan: (item.tinNhan || item.danhSachTinNhan || []).map((m, idx) => ({
      id: m.matinnhan || m.id || `srv-${id}-${idx}`,
      nguoigui: m.nguoigui || 'KHACH_HANG',
      noidung: m.noidung || '',
      thoigian: m.thoigian || new Date().toISOString(),
    })),
  };
}

export function ChatbotProvider({ children }) {
  const { user } = useAuth();
  const scope = user ? `account:${user.manguoidung ?? user.email}` : `guest:${getChatSessionId()}`;
  return <ScopedChatbotProvider key={scope} scope={scope} user={user}>{children}</ScopedChatbotProvider>;
}

function ScopedChatbotProvider({ children, scope, user }) {
  const { chatOpen } = useStore();
  const generation = useRef(0);
  useEffect(() => () => { generation.current += 1; }, []);

  const [chatbotEnabled, setChatbotEnabled] = useState(true);
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [pausedInfo, setPausedInfo] = useState(DEFAULT_PAUSED_INFO);
  const [chatbotMeta, setChatbotMeta] = useState({
    tenHienThi: 'Trợ lý HACT',
    loiChao: '',
    daCauHinhGemini: true,
  });

  const [activeProduct, setActiveProduct] = useState(null);
  const [activeVariant, setActiveVariant] = useState(null);

  const [currentConvId, setCurrentConvId] = useState(() => readSavedConvId(scope));
  const [convStatus, setConvStatus] = useState('AI_DANG_XU_LY');
  const [handoffTicket, setHandoffTicket] = useState(null);
  const [messages, setMessages] = useState(() => [createWelcomeMessage(null, '')]);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [chatError, setChatError] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);

  const [handoffModalOpen, setHandoffModalOpen] = useState(false);
  const [handoffPrefill, setHandoffPrefill] = useState({ topic: 'KHAC', note: '' });

  const [conversations, setConversations] = useState([]);
  const [queueLoading, setQueueLoading] = useState(false);
  const [queueError, setQueueError] = useState('');

  const lastProductIdRef = useRef(null);
  const prevMsgCountRef = useRef(1);

  const markChatRead = useCallback(() => setUnreadCount(0), []);

  useEffect(() => {
    if (chatOpen) {
      setUnreadCount(0);
    }
  }, [chatOpen]);

  const refreshChatbotStatus = useCallback(async () => {
    setStatusLoading(true);
    setStatusError('');
    try {
      const res = await apiChatbotStatus();
      const nextEnabled = Boolean(res?.dangBat ?? true);
      setChatbotEnabled(nextEnabled);
      setChatbotMeta({
        tenHienThi: res?.tenHienThi || 'Trợ lý HACT',
        loiChao: res?.loiChao || '',
        daCauHinhGemini: Boolean(res?.daCauHinhGemini),
      });
      setPausedInfo((prev) => ({
        ...prev,
        defaultPauseReason: res?.thongBaoTamDung || res?.lyDoTamDung || prev.defaultPauseReason,
        hotline: res?.hotline || prev.hotline,
        returnPolicy: res?.chinhSachDoiTra || prev.returnPolicy,
        shippingPolicy: res?.chinhSachGiaoHang || prev.shippingPolicy,
      }));
      if (res?.loiChao) {
        setMessages((prev) => {
          if (prev.length === 1 && String(prev[0].id || '').startsWith('welcome-')) {
            return [createWelcomeMessage(null, res.loiChao)];
          }
          return prev;
        });
      }
      return { ok: true, enabled: nextEnabled };
    } catch (err) {
      setStatusError('Không thể kiểm tra trạng thái trợ lý. Vui lòng thử lại.');
      return { ok: false, error: err?.message };
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const syncActiveConversation = useCallback(
    async (convIdToSync) => {
      const targetId = convIdToSync ?? currentConvId;
      if (!targetId) return null;
      const version = generation.current;
      try {
        const res = await apiChatbotGetConversation(targetId);
        if (version !== generation.current) return null;
        if (res?.trangthai) setConvStatus(res.trangthai);
        if (Array.isArray(res?.tinNhan) && res.tinNhan.length > 0) {
          const mapped = mapServerMessageList(res.tinNhan, scope, targetId);
          if (!chatOpen && mapped.length > prevMsgCountRef.current) {
            const incoming = mapped.slice(prevMsgCountRef.current).filter(
              (msg) => msg.sender === 'STAFF' || msg.sender === 'BOT'
            ).length;
            if (incoming > 0) setUnreadCount((u) => u + incoming);
          }
          prevMsgCountRef.current = mapped.length;
          setMessages(mapped);
        }
        return res;
      } catch (err) {
        if (version !== generation.current) return null;
        if (err?.status === 401 || err?.status === 403 || err?.status === 404) {
          saveActiveConvId(scope, null);
          setCurrentConvId(null);
          setConvStatus('AI_DANG_XU_LY');
          setHandoffTicket(null);
          setMessages([createWelcomeMessage(null, '')]);
          setUnreadCount(0);
        }
        return null;
      }
    },
    [chatOpen, currentConvId, scope]
  );

  useEffect(() => {
    try {
      localStorage.removeItem('hact_sprint6_mock_conversations_v1');
      localStorage.removeItem('hact_sprint6_mock_chatbot_enabled_v1');
    } catch {
      // ignore storage cleanup errors
    }
    refreshChatbotStatus();
    const initialConv = readSavedConvId(scope);
    if (initialConv) {
      syncActiveConversation(initialConv);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!currentConvId) return undefined;
    if (convStatus !== 'CHO_NHAN_VIEN' && convStatus !== 'NHAN_VIEN_DANG_XU_LY') {
      return undefined;
    }
    const timer = setInterval(() => {
      syncActiveConversation(currentConvId);
    }, 4000);
    return () => clearInterval(timer);
  }, [currentConvId, convStatus, syncActiveConversation]);

  const setActiveProductContext = useCallback(
    (product, variant) => {
      setActiveProduct(product || null);
      setActiveVariant(variant || null);
      if (product?.id && product.id !== lastProductIdRef.current) {
        lastProductIdRef.current = product.id;
        setMessages((prev) => {
          if (prev.length === 1 && String(prev[0].id || '').startsWith('welcome-')) {
            return [createWelcomeMessage(product, chatbotMeta.loiChao)];
          }
          return prev;
        });
      }
    },
    [chatbotMeta.loiChao]
  );

  const clearActiveProductContext = useCallback(() => {
    setActiveProduct(null);
    setActiveVariant(null);
    lastProductIdRef.current = null;
    setMessages((prev) => prev.length === 1 && String(prev[0].id).startsWith('welcome-') ? [createWelcomeMessage(null, chatbotMeta.loiChao)] : prev);
  }, [chatbotMeta.loiChao]);

  // HN5-1088, HN5-1089, HN5-1213, HN5-1216: Hỏi đáp & gợi ý sản phẩm từ dữ liệu thực
  const sendProductQuestion = useCallback(
    async (rawText, options = {}) => {
      const text = String(rawText || '').trim();
      if (!text || sendingMessage) return { ok: false };

      if (!chatbotEnabled && convStatus === 'AI_DANG_XU_LY') {
        setChatError('Trợ lý AI đang tạm dừng. Vui lòng gửi yêu cầu nhân viên hỗ trợ.');
        return { ok: false };
      }

      setChatError('');
      const productRef = options.product || activeProduct;
      const variantRef = options.variant || activeVariant;

      const optimisticUserMsg = {
        id: `u-opt-${Date.now()}`,
        sender: 'USER',
        text,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, optimisticUserMsg]);

      const version = ++generation.current;
      setSendingMessage(true);
      try {
        const res = await apiChatbotAsk(text, currentConvId, {
          mamau: productRef?.id || undefined,
          masku: variantRef?.sku || undefined,
          madon: options.madon || undefined,
        });

        if (generation.current !== version) return { ok: false };
        if (res?.mahoithoai) {
          setCurrentConvId(res.mahoithoai);
          saveActiveConvId(scope, res.mahoithoai);
        }
        if (res?.trangthai) {
          setConvStatus(res.trangthai);
        }

        const serverCards = res?.sanPhamGoiY;
        if (Array.isArray(res?.tinNhan) && res.tinNhan.length > 0) {
          const mapped = mapServerMessageList(res.tinNhan, scope, res.mahoithoai ?? currentConvId, serverCards);
          prevMsgCountRef.current = mapped.length;
          setMessages(mapped);
        } else {
          const replyTxt = res?.traLoi || 'HACT đã tiếp nhận thông tin của bạn.';
          setMessages((prev) => {
            const next = [
              ...prev,
              {
                id: `b-${Date.now()}`,
                sender: 'BOT',
                text: replyTxt,
                recommendedProducts: normalizeCards(serverCards),
                timestamp: new Date().toISOString(),
              },
            ];
            prevMsgCountRef.current = next.length;
            return next;
          });
        }
        return { ok: true, data: res };
      } catch (err) {
        if (generation.current !== version) return { ok: false };
        if (err?.status === 503) {
          setChatbotEnabled(false);
        }
        const msg = err?.status === 503 ? 'Trợ lý đang tạm dừng.' : 'Chưa gửi được tin nhắn. Vui lòng thử lại.';
        setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
        setChatError(msg);
        return { ok: false, message: msg };
      } finally {
        setSendingMessage(false);
      }
    },
    [activeProduct, activeVariant, chatbotEnabled, convStatus, currentConvId, scope, sendingMessage]
  );

  const appendSizeRecommendationToChat = useCallback(
    async (queryText, _rec, product) => {
      return sendProductQuestion(queryText, { product: product || activeProduct });
    },
    [activeProduct, sendProductQuestion]
  );

  const resetCustomerChat = useCallback(() => {
    generation.current += 1;
    try { sessionStorage.removeItem(`hact_chat_cards:${scope}:${currentConvId}`); } catch { /* optional cache */ }
    saveActiveConvId(scope, null);
    setCurrentConvId(null);
    setConvStatus('AI_DANG_XU_LY');
    setHandoffTicket(null);
    setChatError('');
    setUnreadCount(0);
    prevMsgCountRef.current = 1;
    setMessages([createWelcomeMessage(activeProduct, chatbotMeta.loiChao)]);
  }, [activeProduct, chatbotMeta.loiChao, currentConvId, scope]);

  const openHandoffModal = useCallback((prefill = {}) => {
    setHandoffPrefill({
      topic: prefill.topic || 'KHAC',
      note: prefill.note || '',
      priority: prefill.priority || 'BINH_THUONG',
    });
    setHandoffModalOpen(true);
  }, []);

  const closeHandoffModal = useCallback(() => {
    setHandoffModalOpen(false);
  }, []);

  const submitSupportRequest = useCallback(
    async ({ customerName, contact, topic, priority, note }) => {
      const topicObj = SUPPORT_TOPICS.find((t) => t.value === topic) || SUPPORT_TOPICS[0];
      const priorityLabel = priority === 'GAP' ? ' · Gấp' : '';
      const composedReason = `[${topicObj.label}${priorityLabel}] ${note.trim()}`;

      try {
        const version = ++generation.current;
        const res = await apiChatbotHandoff(currentConvId, {
          tenkhach: customerName.trim(),
          lienhe: contact.trim(),
          mamau: activeProduct?.id || '',
          masku: activeVariant?.sku || '',
          lydochuyen: composedReason,
        });

        if (version !== generation.current) return { ok: false };
        const convId = res?.mahoithoai;
        if (convId) {
          setCurrentConvId(convId);
          saveActiveConvId(scope, convId);
        }
        setConvStatus(res?.trangthai || 'CHO_NHAN_VIEN');

        if (Array.isArray(res?.tinNhan) && res.tinNhan.length > 0) {
          const mapped = mapServerMessageList(res.tinNhan, scope, convId);
          prevMsgCountRef.current = mapped.length;
          setMessages(mapped);
        }

        const ticket = {
          id: convId,
          code: res?.maHienThi || `HT-${convId}`,
          customerName: customerName.trim(),
          contact: contact.trim(),
          topicLabel: topicObj.label,
          priority,
          note: note.trim(),
          createdAt: new Date().toISOString(),
        };
        setHandoffTicket(ticket);
        return { ok: true, ticket };
      } catch (err) {
        return {
          ok: false,
          message: 'Chưa chuyển được hội thoại. Vui lòng thử lại.',
        };
      }
    },
    [activeProduct, activeVariant, currentConvId, scope]
  );

  const cancelWaitingRequest = useCallback(() => {
    resetCustomerChat();
  }, [resetCustomerChat]);

  const refreshConversations = useCallback(async (params = {}) => {
    setQueueLoading(true);
    setQueueError('');
    try {
      const res = await apiAdminGetConversations(params);
      const rawList = Array.isArray(res) ? res : res?.danhSach || res?.content || [];
      setConversations(rawList.map(normalizeServerConversation));
      return { ok: true };
    } catch (err) {
      setQueueError(err?.message || 'Không thể tải danh sách hội thoại từ máy chủ.');
      return { ok: false, message: err?.message };
    } finally {
      setQueueLoading(false);
    }
  }, []);

  const mergeUpdatedConversation = useCallback(
    (dto) => {
      if (!dto) return null;
      const normalized = normalizeServerConversation(dto);
      setConversations((prev) => {
        const exists = prev.some((c) => c.mahoithoai === normalized.mahoithoai);
        if (exists) {
          return prev.map((c) => (c.mahoithoai === normalized.mahoithoai ? normalized : c));
        }
        return [normalized, ...prev];
      });
      if (normalized.mahoithoai === currentConvId) {
        setConvStatus(normalized.trangthai);
        setMessages(mapServerMessageList(dto.tinNhan || normalized.tinNhan, scope, currentConvId));
      }
      return normalized;
    },
    [currentConvId, scope]
  );

  const claimConversation = useCallback(
    async (convId) => {
      const res = await apiAdminClaimConversation(convId);
      const updated = mergeUpdatedConversation(res?.hoiThoai);
      return {
        ok: true,
        staffName: updated?.nhanVienTiepNhan || user?.hoten || 'Nhân viên HACT',
        hoiThoai: updated,
      };
    },
    [mergeUpdatedConversation, user?.hoten]
  );

  const replyConversation = useCallback(
    async (convId, rawText) => {
      const text = String(rawText || '').trim();
      if (!text) return { ok: false, message: 'Vui lòng nhập nội dung phản hồi.' };
      const res = await apiAdminReplyConversation(convId, text);
      mergeUpdatedConversation(res?.hoiThoai);
      return { ok: true };
    },
    [mergeUpdatedConversation]
  );

  const updateServerConversationStatus = useCallback(
    async (convId, nextStatus) => {
      const res = await apiAdminUpdateConversationStatus(convId, nextStatus);
      mergeUpdatedConversation(res?.hoiThoai);
      return { ok: true, message: res?.message };
    },
    [mergeUpdatedConversation]
  );

  const closeConversation = useCallback(
    (convId) => updateServerConversationStatus(convId, 'DA_DONG'),
    [updateServerConversationStatus]
  );

  const returnConversationToQueue = useCallback(
    (convId) => updateServerConversationStatus(convId, 'CHO_NHAN_VIEN'),
    [updateServerConversationStatus]
  );

  const reopenConversation = useCallback(
    (convId) => updateServerConversationStatus(convId, 'CHO_NHAN_VIEN'),
    [updateServerConversationStatus]
  );

  const value = {
    chatbotEnabled,
    setChatbotEnabled,
    statusLoading,
    statusError,
    pausedInfo,
    chatbotMeta,
    refreshChatbotStatus,

    activeProduct,
    activeVariant,
    setActiveProductContext,
    clearActiveProductContext,

    messages,
    currentConvId,
    convStatus,
    handoffTicket,
    sendingMessage,
    chatError,
    setChatError,
    unreadCount,
    markChatRead,
    sendProductQuestion,
    appendSizeRecommendationToChat,
    resetCustomerChat,
    syncActiveConversation,

    handoffModalOpen,
    handoffPrefill,
    openHandoffModal,
    closeHandoffModal,
    submitSupportRequest,
    cancelWaitingRequest,

    conversations,
    queueLoading,
    queueError,
    refreshConversations,
    claimConversation,
    replyConversation,
    closeConversation,
    returnConversationToQueue,
    reopenConversation,
  };

  return <ChatbotContext.Provider value={value}>{children}</ChatbotContext.Provider>;
}

export function useChatbot() {
  const ctx = useContext(ChatbotContext);
  if (!ctx) throw new Error('useChatbot must be used inside ChatbotProvider');
  return ctx;
}
