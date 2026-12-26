import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  apiAdminClaimConversation,
  apiAdminGetConversations,
  apiAdminReplyConversation,
  apiChatbotAsk,
  apiChatbotHandoff,
  apiChatbotStatus,
} from '../services/api';
import { isMissingEndpointError } from '../utils/orderHelpers';
import {
  MOCK_PAUSED_CONFIG,
  SUPPORT_TOPICS,
  createInitialMockConversations,
} from '../data/chatbotMockData';
import { buildProductQuestionReply } from '../utils/chatbotMockEngine';
import { useAuth } from './AuthContext';
import { useStore } from './StoreContext';

const ChatbotContext = createContext(null);

const CONVERSATIONS_STORAGE_KEY = 'hact_sprint6_mock_conversations_v1';
const CHATBOT_ENABLED_STORAGE_KEY = 'hact_sprint6_mock_chatbot_enabled_v1';

function loadSavedConversations() {
  try {
    const raw = localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
    if (!raw) return createInitialMockConversations();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : createInitialMockConversations();
  } catch {
    return createInitialMockConversations();
  }
}

function loadSavedEnabledFlag() {
  try {
    const raw = localStorage.getItem(CHATBOT_ENABLED_STORAGE_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

function createWelcomeMessage(product) {
  return {
    id: `welcome-${Date.now()}`,
    sender: 'BOT',
    text: product
      ? `Xin chào! Mình là Trợ lý HACT. Bạn cần hỏi giá, tồn kho, chất liệu hay chọn size cho ${product.name} (${product.id})?`
      : 'Xin chào! Bạn cần hỏi giá, tồn kho mẫu nào, tìm kích cỡ phù hợp hay chính sách đổi trả 7 ngày?',
    timestamp: new Date().toISOString(),
  };
}

function normalizeServerConversation(item) {
  const id = item.mahoithoai ?? item.id ?? Date.now();
  return {
    mahoithoai: id,
    maHienThi: item.maHienThi || `HT-${id}`,
    trangthai: item.trangthai || 'CHO_NHAN_VIEN',
    mucDoUuTien: item.mucDoUuTien || 'BINH_THUONG',
    chuDe: item.chuDe || 'KHAC',
    chuDeLabel: item.chuDeLabel || 'Hỗ trợ khách hàng',
    khachHang: {
      hoten: item.tenKhachHang || item.khachHang?.hoten || item.nguoidung?.hoten || 'Khách hàng website',
      lienHe: item.sodienthoai || item.khachHang?.lienHe || item.nguoidung?.sodienthoai || 'Chưa cung cấp',
      email: item.email || item.khachHang?.email || item.nguoidung?.email || '',
    },
    sanPham: item.sanPham || null,
    lyDoChuyen: item.lyDoChuyen || '',
    nhanVienTiepNhan:
      item.tenNhanVienTiepNhan || item.nhanVienTiepNhan || item.nhanvientiepnhan || null,
    thoiGianTiepNhan: item.thoigiantiepnhan || item.thoiGianTiepNhan || null,
    ngayTao: item.ngaytao || item.ngayTao || new Date().toISOString(),
    ngayCapNhat: item.ngaycapnhat || item.ngayCapNhat || new Date().toISOString(),
    isMockData: Boolean(item.isMockData),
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
  const { products } = useStore();

  // Trạng thái bật / tạm dừng của Chatbot AI (HN5-1218)
  const [chatbotEnabled, setChatbotEnabled] = useState(loadSavedEnabledFlag);
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [pausedInfo, setPausedInfo] = useState(MOCK_PAUSED_CONFIG);
  const [isMockMode, setIsMockMode] = useState(true);

  // Ngữ cảnh sản phẩm hiện tại (HN5-1214 & HN5-1090)
  const [activeProduct, setActiveProduct] = useState(null);
  const [activeVariant, setActiveVariant] = useState(null);

  // Phiên chat phía khách hàng
  const [currentConvId, setCurrentConvId] = useState(null);
  const [convStatus, setConvStatus] = useState('AI_DANG_XU_LY'); // AI_DANG_XU_LY | CHO_NHAN_VIEN | NHAN_VIEN_DANG_XU_LY | DA_DONG
  const [handoffTicket, setHandoffTicket] = useState(null);
  const [messages, setMessages] = useState(() => [createWelcomeMessage(null)]);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [chatError, setChatError] = useState('');

  // Modal yêu cầu nhân viên hỗ trợ (HN5-1086 & HN5-1203)
  const [handoffModalOpen, setHandoffModalOpen] = useState(false);
  const [handoffPrefill, setHandoffPrefill] = useState({ topic: 'TU_VAN_SIZE', note: '' });

  // Danh sách hội thoại chờ phía quản trị/nhân viên (HN5-1219)
  const [conversations, setConversations] = useState(loadSavedConversations);
  const [queueLoading, setQueueLoading] = useState(false);
  const [queueError, setQueueError] = useState('');
  const [queueIsMock, setQueueIsMock] = useState(true);

  const lastProductIdRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(conversations));
    } catch {
      // ignore quota errors
    }
  }, [conversations]);

  useEffect(() => {
    try {
      localStorage.setItem(CHATBOT_ENABLED_STORAGE_KEY, String(chatbotEnabled));
    } catch {
      // ignore quota errors
    }
  }, [chatbotEnabled]);

  // Kiểm tra trạng thái Chatbot AI từ Backend (dự phòng Frontend mock nếu Backend chưa triển khai)
  const refreshChatbotStatus = useCallback(async () => {
    setStatusLoading(true);
    setStatusError('');
    try {
      const res = await apiChatbotStatus();
      const nextEnabled = Boolean(res?.dangBat ?? true);
      setChatbotEnabled(nextEnabled);
      setIsMockMode(false);
      if (res?.lyDoTamDung || res?.hotline) {
        setPausedInfo((prev) => ({
          ...prev,
          defaultPauseReason: res.lyDoTamDung || prev.defaultPauseReason,
          hotline: res.hotline || prev.hotline,
        }));
      }
      return { ok: true, enabled: nextEnabled, isMock: false };
    } catch (err) {
      // Nếu Backend chưa có GET /api/chatbot/trang-thai hoặc chưa chạy -> giữ chế độ mô phỏng Frontend
      setIsMockMode(true);
      if (!isMissingEndpointError(err) && err?.status) {
        setStatusError(err.message);
      }
      return { ok: true, enabled: chatbotEnabled, isMock: true };
    } finally {
      setStatusLoading(false);
    }
  }, [chatbotEnabled]);

  useEffect(() => {
    refreshChatbotStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cho phép bật/tắt mô phỏng trạng thái tạm dừng ở Frontend để kiểm thử HN5-1218
  const toggleMockChatbotStatus = useCallback((nextVal) => {
    setChatbotEnabled((prev) => {
      const resolved = typeof nextVal === 'boolean' ? nextVal : !prev;
      return resolved;
    });
    setIsMockMode(true);
  }, []);

  // Gắn ngữ cảnh sản phẩm khi khách xem trang chi tiết sản phẩm (HN5-1214)
  const setActiveProductContext = useCallback((product, variant) => {
    setActiveProduct(product || null);
    setActiveVariant(variant || null);
    if (product?.id && product.id !== lastProductIdRef.current) {
      lastProductIdRef.current = product.id;
      setMessages((prev) => {
        if (prev.length === 1 && String(prev[0].id || '').startsWith('welcome-')) {
          return [createWelcomeMessage(product)];
        }
        return prev;
      });
    }
  }, []);

  const clearActiveProductContext = useCallback(() => {
    setActiveProduct(null);
    setActiveVariant(null);
  }, []);

  // HN5-1090: Gửi câu hỏi về sản phẩm
  const sendProductQuestion = useCallback(
    async (rawText, options = {}) => {
      const text = String(rawText || '').trim();
      if (!text || sendingMessage) return { ok: false };

      if (!chatbotEnabled && convStatus === 'AI_DANG_XU_LY') {
        setChatError('Chatbot AI đang tạm dừng. Vui lòng chuyển hội thoại cho nhân viên hỗ trợ.');
        return { ok: false };
      }

      setChatError('');
      const productRef = options.product || activeProduct;
      const variantRef = options.variant || activeVariant;
      const userMsg = {
        id: `u-${Date.now()}`,
        sender: 'USER',
        text,
        productContext: productRef
          ? {
              id: productRef.id,
              name: productRef.name,
              sku: variantRef?.sku || '',
              color: variantRef?.color || '',
              size: variantRef?.size || '',
            }
          : null,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userMsg]);

      // Nếu hội thoại đang do nhân viên phụ trách hoặc đang chờ nhân viên -> ghi trực tiếp vào hội thoại đó
      if (convStatus === 'CHO_NHAN_VIEN' || convStatus === 'NHAN_VIEN_DANG_XU_LY') {
        if (currentConvId) {
          setConversations((prev) =>
            prev.map((c) =>
              c.mahoithoai === currentConvId
                ? {
                    ...c,
                    ngayCapNhat: userMsg.timestamp,
                    tinNhan: [
                      ...c.tinNhan,
                      {
                        id: userMsg.id,
                        nguoigui: 'KHACH_HANG',
                        noidung: text,
                        thoigian: userMsg.timestamp,
                      },
                    ],
                  }
                : c
            )
          );
        }
        setMessages((prev) => [
          ...prev,
          {
            id: `sys-${Date.now() + 1}`,
            sender: 'SYSTEM',
            text:
              convStatus === 'CHO_NHAN_VIEN'
                ? 'Tin nhắn đã được bổ sung vào yêu cầu chờ nhân viên hỗ trợ.'
                : 'Tin nhắn đã được gửi đến nhân viên đang hỗ trợ bạn.',
            timestamp: new Date().toISOString(),
          },
        ]);
        return { ok: true };
      }

      setSendingMessage(true);
      try {
        const res = await apiChatbotAsk(text, currentConvId);
        if (res?.mahoithoai) setCurrentConvId(res.mahoithoai);
        setIsMockMode(false);
        setMessages((prev) => [
          ...prev,
          {
            id: `b-${Date.now()}`,
            sender: 'BOT',
            text: res?.traLoi || 'Dạ HACT đã tiếp nhận câu hỏi của bạn.',
            timestamp: new Date().toISOString(),
          },
        ]);
        return { ok: true, isMock: false };
      } catch (err) {
        // Fallback sang Frontend Mock AI Engine khi Backend chưa có API /api/chatbot/hoi
        setIsMockMode(true);
        if (!isMissingEndpointError(err) && err?.status && err.status >= 400 && err.status < 500) {
          setChatError(err.message);
          return { ok: false, message: err.message };
        }

        // Tạo độ trễ ngắn tự nhiên để hiển thị trạng thái loading/typing rõ ràng
        await new Promise((resolve) => setTimeout(resolve, 420));

        const mockReply = buildProductQuestionReply({
          question: text,
          product: productRef,
          currentVariant: variantRef,
          allProducts: products,
        });

        setMessages((prev) => [
          ...prev,
          {
            id: `b-${Date.now()}`,
            sender: 'BOT',
            text: mockReply.text,
            suggestHandoff: Boolean(mockReply.suggestHandoff),
            suggestSizeFinder: Boolean(mockReply.suggestSizeFinder),
            variantChips: mockReply.variantChips || null,
            sizeRecommendation: mockReply.sizeRecommendation || null,
            isMockReply: true,
            timestamp: new Date().toISOString(),
          },
        ]);
        return { ok: true, isMock: true, mockReply };
      } finally {
        setSendingMessage(false);
      }
    },
    [activeProduct, activeVariant, chatbotEnabled, convStatus, currentConvId, products, sendingMessage]
  );

  // HN5-1091: Đẩy kết quả tra cứu size vào dòng hội thoại chat
  const appendSizeRecommendationToChat = useCallback((queryText, rec, product) => {
    const now = new Date().toISOString();
    const userMsg = {
      id: `u-size-${Date.now()}`,
      sender: 'USER',
      text: queryText,
      timestamp: now,
    };
    const botLines = [
      rec.recommendedSize
        ? `Kết quả tìm kích cỡ cho ${product ? `${product.name} (${product.id})` : rec.categoryLabel}: Đề xuất **Size ${rec.recommendedSize}**.`
        : `${rec.headline}.`,
      rec.summary,
    ];
    if (rec.stockInfo?.message) botLines.push(rec.stockInfo.message);

    const botMsg = {
      id: `b-size-${Date.now() + 1}`,
      sender: 'BOT',
      text: botLines.join('\n'),
      sizeRecommendation: rec,
      suggestHandoff: Boolean(rec.needsStaffConsult),
      isMockReply: true,
      timestamp: now,
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
  }, []);

  const resetCustomerChat = useCallback(() => {
    setCurrentConvId(null);
    setConvStatus('AI_DANG_XU_LY');
    setHandoffTicket(null);
    setChatError('');
    setMessages([createWelcomeMessage(activeProduct)]);
  }, [activeProduct]);

  // HN5-1203 & HN5-1086: Mở modal chuyển hội thoại / yêu cầu nhân viên hỗ trợ
  const openHandoffModal = useCallback((prefill = {}) => {
    setHandoffPrefill({
      topic: prefill.topic || 'TU_VAN_SIZE',
      note: prefill.note || '',
      priority: prefill.priority || 'BINH_THUONG',
    });
    setHandoffModalOpen(true);
  }, []);

  const closeHandoffModal = useCallback(() => {
    setHandoffModalOpen(false);
  }, []);

  // HN5-1086: Gửi yêu cầu nhân viên hỗ trợ & đồng bộ vào danh sách hội thoại chờ (HN5-1219)
  const submitSupportRequest = useCallback(
    async ({ customerName, contact, topic, priority, note }) => {
      const topicObj = SUPPORT_TOPICS.find((t) => t.value === topic) || SUPPORT_TOPICS[0];
      const now = new Date().toISOString();
      let resolvedConvId = currentConvId || Date.now();
      let usedMock = false;

      try {
        const res = await apiChatbotHandoff(currentConvId);
        if (res?.mahoithoai) resolvedConvId = res.mahoithoai;
        setIsMockMode(false);
      } catch {
        usedMock = true;
        setIsMockMode(true);
        resolvedConvId = currentConvId || Math.floor(1010 + (Date.now() % 8900));
      }

      const maHienThi = `HT-${resolvedConvId}`;
      const transcript = messages
        .filter((m) => !String(m.id || '').startsWith('welcome-'))
        .map((m) => ({
          id: m.id,
          nguoigui:
            m.sender === 'USER'
              ? 'KHACH_HANG'
              : m.sender === 'STAFF'
              ? 'NHAN_VIEN'
              : m.sender === 'SYSTEM'
              ? 'HE_THONG'
              : 'CHATBOT_AI',
          noidung: m.text,
          thoigian: m.timestamp || now,
        }));

      transcript.push({
        id: `req-${Date.now()}`,
        nguoigui: 'KHACH_HANG',
        noidung: `[Yêu cầu nhân viên · ${topicObj.label}] ${note}`,
        thoigian: now,
      });
      transcript.push({
        id: `sys-${Date.now() + 1}`,
        nguoigui: 'HE_THONG',
        noidung: `Đã chuyển hội thoại ${maHienThi} sang hàng chờ nhân viên CSKH (${
          priority === 'GAP' ? 'Ưu tiên gấp' : 'Bình thường'
        }).`,
        thoigian: now,
      });

      const newConvRecord = {
        mahoithoai: resolvedConvId,
        maHienThi,
        trangthai: 'CHO_NHAN_VIEN',
        mucDoUuTien: priority || 'BINH_THUONG',
        chuDe: topicObj.value,
        chuDeLabel: topicObj.label,
        khachHang: {
          hoten: customerName.trim(),
          lienHe: contact.trim(),
          email: contact.includes('@') ? contact.trim() : user?.email || '',
        },
        sanPham: activeProduct
          ? {
              id: activeProduct.id,
              name: activeProduct.name,
              sku: activeVariant?.sku || '',
              color: activeVariant?.color || '',
              size: activeVariant?.size || '',
              price: activeVariant?.price || 0,
              image: activeVariant?.image || activeProduct.image,
            }
          : null,
        lyDoChuyen: note.trim(),
        nhanVienTiepNhan: null,
        thoiGianTiepNhan: null,
        ngayTao: now,
        ngayCapNhat: now,
        isMockData: usedMock,
        tinNhan: transcript,
      };

      setConversations((prev) => {
        const exists = prev.some((c) => c.mahoithoai === resolvedConvId);
        if (exists) {
          return prev.map((c) => (c.mahoithoai === resolvedConvId ? newConvRecord : c));
        }
        return [newConvRecord, ...prev];
      });

      const ticket = {
        id: resolvedConvId,
        code: maHienThi,
        customerName: customerName.trim(),
        contact: contact.trim(),
        topicLabel: topicObj.label,
        priority,
        note: note.trim(),
        createdAt: now,
        isMockData: usedMock,
      };

      setCurrentConvId(resolvedConvId);
      setConvStatus('CHO_NHAN_VIEN');
      setHandoffTicket(ticket);
      setMessages((prev) => [
        ...prev,
        {
          id: `handoff-sys-${Date.now()}`,
          sender: 'SYSTEM',
          text: `Đã chuyển hội thoại ${maHienThi} sang nhân viên hỗ trợ (${topicObj.label}). Thời gian phản hồi dự kiến: 2–5 phút. Trợ lý AI tạm dừng trả lời tự động cho phiên này.`,
          timestamp: now,
        },
      ]);

      return { ok: true, ticket };
    },
    [activeProduct, activeVariant, currentConvId, messages, user?.email]
  );

  const cancelWaitingRequest = useCallback(() => {
    if (currentConvId) {
      setConversations((prev) =>
        prev.map((c) =>
          c.mahoithoai === currentConvId
            ? {
                ...c,
                trangthai: 'AI_DANG_XU_LY',
                ngayCapNhat: new Date().toISOString(),
              }
            : c
        )
      );
    }
    setConvStatus('AI_DANG_XU_LY');
    setHandoffTicket(null);
    setMessages((prev) => [
      ...prev,
      {
        id: `cancel-wait-${Date.now()}`,
        sender: 'SYSTEM',
        text: 'Bạn đã quay lại trò chuyện với Trợ lý AI HACT.',
        timestamp: new Date().toISOString(),
      },
    ]);
  }, [currentConvId]);

  // ===== HN5-1219: Các thao tác danh sách hội thoại chờ phía Nhân viên / Quản trị =====
  const refreshConversations = useCallback(async () => {
    setQueueLoading(true);
    setQueueError('');
    try {
      const res = await apiAdminGetConversations();
      const rawList = Array.isArray(res) ? res : res?.danhSach || res?.content || null;
      if (rawList) {
        setConversations(rawList.map(normalizeServerConversation));
        setQueueIsMock(false);
        return { ok: true, isMock: false };
      }
      setQueueIsMock(true);
      return { ok: true, isMock: true };
    } catch (err) {
      setQueueIsMock(true);
      if (!isMissingEndpointError(err) && err?.status && err.status !== 401 && err.status !== 403) {
        setQueueError(err.message);
      }
      return { ok: true, isMock: true };
    } finally {
      setQueueLoading(false);
    }
  }, []);

  const claimConversation = useCallback(
    async (convId) => {
      const staffName = user?.hoten || 'Linh Nhân Viên';
      const now = new Date().toISOString();
      try {
        await apiAdminClaimConversation(convId);
      } catch {
        // Fallback mô phỏng Frontend
      }
      setConversations((prev) =>
        prev.map((c) =>
          c.mahoithoai === convId
            ? {
                ...c,
                trangthai: 'NHAN_VIEN_DANG_XU_LY',
                nhanVienTiepNhan: staffName,
                thoiGianTiepNhan: now,
                ngayCapNhat: now,
                tinNhan: [
                  ...c.tinNhan,
                  {
                    id: `claim-${Date.now()}`,
                    nguoigui: 'HE_THONG',
                    noidung: `${staffName} đã tiếp nhận hội thoại.`,
                    thoigian: now,
                  },
                ],
              }
            : c
        )
      );
      if (convId === currentConvId) {
        setConvStatus('NHAN_VIEN_DANG_XU_LY');
        setMessages((prev) => [
          ...prev,
          {
            id: `staff-join-${Date.now()}`,
            sender: 'SYSTEM',
            text: `${staffName} đã tiếp nhận hội thoại và đang hỗ trợ bạn.`,
            timestamp: now,
          },
        ]);
      }
      return { ok: true, staffName };
    },
    [currentConvId, user?.hoten]
  );

  const replyConversation = useCallback(
    async (convId, rawText) => {
      const text = String(rawText || '').trim();
      if (!text) return { ok: false, message: 'Vui lòng nhập nội dung phản hồi.' };
      const staffName = user?.hoten || 'Linh Nhân Viên';
      const now = new Date().toISOString();

      try {
        await apiAdminReplyConversation(convId, text);
      } catch {
        // Fallback mô phỏng Frontend
      }

      const newMsg = {
        id: `staff-reply-${Date.now()}`,
        nguoigui: 'NHAN_VIEN',
        noidung: text,
        thoigian: now,
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.mahoithoai === convId
            ? {
                ...c,
                trangthai: 'NHAN_VIEN_DANG_XU_LY',
                nhanVienTiepNhan: c.nhanVienTiepNhan || staffName,
                ngayCapNhat: now,
                tinNhan: [...c.tinNhan, newMsg],
              }
            : c
        )
      );

      if (convId === currentConvId) {
        setConvStatus('NHAN_VIEN_DANG_XU_LY');
        setMessages((prev) => [
          ...prev,
          {
            id: newMsg.id,
            sender: 'STAFF',
            senderName: staffName,
            text,
            timestamp: now,
          },
        ]);
      }

      return { ok: true };
    },
    [currentConvId, user?.hoten]
  );

  const updateConversationStatusLocal = useCallback(
    (convId, nextStatus, systemMessage) => {
      const now = new Date().toISOString();
      setConversations((prev) =>
        prev.map((c) =>
          c.mahoithoai === convId
            ? {
                ...c,
                trangthai: nextStatus,
                nhanVienTiepNhan: nextStatus === 'CHO_NHAN_VIEN' ? null : c.nhanVienTiepNhan,
                ngayCapNhat: now,
                tinNhan: systemMessage
                  ? [
                      ...c.tinNhan,
                      {
                        id: `st-${Date.now()}`,
                        nguoigui: 'HE_THONG',
                        noidung: systemMessage,
                        thoigian: now,
                      },
                    ]
                  : c.tinNhan,
              }
            : c
        )
      );
      if (convId === currentConvId) {
        setConvStatus(nextStatus);
      }
    },
    [currentConvId]
  );

  const closeConversation = useCallback(
    (convId) => {
      const staffName = user?.hoten || 'Nhân viên HACT';
      updateConversationStatusLocal(
        convId,
        'DA_DONG',
        `${staffName} đã đánh dấu hoàn tất và đóng hội thoại.`
      );
    },
    [updateConversationStatusLocal, user?.hoten]
  );

  const returnConversationToQueue = useCallback(
    (convId) => {
      updateConversationStatusLocal(
        convId,
        'CHO_NHAN_VIEN',
        'Hội thoại đã được trả về danh sách chờ nhân viên khác tiếp nhận.'
      );
    },
    [updateConversationStatusLocal]
  );

  const reopenConversation = useCallback(
    (convId) => {
      updateConversationStatusLocal(
        convId,
        'CHO_NHAN_VIEN',
        'Hội thoại đã được mở lại và đưa vào hàng chờ tiếp nhận.'
      );
    },
    [updateConversationStatusLocal]
  );

  const resetMockConversations = useCallback(() => {
    setConversations(createInitialMockConversations());
  }, []);

  const value = {
    // Status & paused (HN5-1218)
    chatbotEnabled,
    statusLoading,
    statusError,
    pausedInfo,
    isMockMode,
    refreshChatbotStatus,
    toggleMockChatbotStatus,

    // Product context (HN5-1214)
    activeProduct,
    activeVariant,
    setActiveProductContext,
    clearActiveProductContext,

    // Customer chat (HN5-1090, HN5-1091)
    messages,
    currentConvId,
    convStatus,
    handoffTicket,
    sendingMessage,
    chatError,
    setChatError,
    sendProductQuestion,
    appendSizeRecommendationToChat,
    resetCustomerChat,

    // Handoff modal & support request (HN5-1203, HN5-1086)
    handoffModalOpen,
    handoffPrefill,
    openHandoffModal,
    closeHandoffModal,
    submitSupportRequest,
    cancelWaitingRequest,

    // Admin waiting conversations (HN5-1219)
    conversations,
    queueLoading,
    queueError,
    queueIsMock,
    refreshConversations,
    claimConversation,
    replyConversation,
    closeConversation,
    returnConversationToQueue,
    reopenConversation,
    resetMockConversations,
  };

  return <ChatbotContext.Provider value={value}>{children}</ChatbotContext.Provider>;
}

export function useChatbot() {
  const ctx = useContext(ChatbotContext);
  if (!ctx) throw new Error('useChatbot must be used inside ChatbotProvider');
  return ctx;
}
