import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Headphones,
  MessageSquare,
  Package,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShoppingBag,
  SlidersHorizontal,
  User,
  XCircle,
} from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import { useAuth } from '../context/AuthContext';
import { useChatbot } from '../context/ChatbotContext';
import {
  CONVERSATION_STATUS_META,
  STAFF_QUICK_REPLIES,
  SUPPORT_TOPICS,
} from '../utils/chatbotSizeEngine';
import { formatVND } from '../utils/format';
import {
  ORDER_STATUS_OPTIONS,
  PAYMENT_STATUS_OPTIONS,
  getOrderStatusStyle,
  getPaymentStatusStyle,
} from '../utils/orderHelpers';

function formatOrderStatusLabel(rawStatus) {
  const found = ORDER_STATUS_OPTIONS.find((o) => o.value === rawStatus);
  return found ? found.label : rawStatus;
}

function formatPaymentStatusLabel(rawStatus) {
  const found = PAYMENT_STATUS_OPTIONS.find((o) => o.value === rawStatus);
  return found ? found.label : rawStatus;
}

function formatRelativeTime(iso) {
  if (!iso || Number.isNaN(Date.parse(iso))) return '';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (diffMs < 60000) return 'Vừa xong';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${mins} phút trước`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} giờ trước`;
  const days = Math.floor(hrs / 24);
  return `${days} ngày trước`;
}

function formatClockTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

// HN5-1093 & HN5-1220: Tiếp nhận và xử lý hội thoại khách hàng (Figma AI-04 · 3 cột đồng bộ MySQL)
export default function AdminConversationsPage() {
  const { user } = useAuth();
  const {
    chatbotEnabled,
    conversations,
    queueLoading,
    queueError,
    refreshConversations,
    refreshChatbotStatus,
    claimConversation,
    replyConversation,
    closeConversation,
    returnConversationToQueue,
    reopenConversation,
  } = useChatbot();

  const [statusTab, setStatusTab] = useState('CHO_NHAN_VIEN');
  const [searchTerm, setSearchTerm] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [topicFilter, setTopicFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replyError, setReplyError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const detailScrollRef = useRef(null);

  useEffect(() => {
    refreshChatbotStatus();
    refreshConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const counts = useMemo(() => {
    const waiting = conversations.filter((c) => c.trangthai === 'CHO_NHAN_VIEN').length;
    const handling = conversations.filter((c) => c.trangthai === 'NHAN_VIEN_DANG_XU_LY').length;
    const ai = conversations.filter((c) => c.trangthai === 'AI_DANG_XU_LY').length;
    const closed = conversations.filter((c) => c.trangthai === 'DA_DONG').length;
    return { waiting, handling, ai, closed, all: conversations.length };
  }, [conversations]);

  const filteredList = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return conversations
      .filter((conv) => {
        if (statusTab !== 'ALL' && conv.trangthai !== statusTab) return false;
        if (priorityFilter !== 'ALL' && conv.mucDoUuTien !== priorityFilter) return false;
        if (topicFilter !== 'ALL' && conv.chuDe !== topicFilter) return false;
        if (!q) return true;

        const lastMsg = conv.tinNhan?.[conv.tinNhan.length - 1]?.noidung || '';
        return (
          conv.maHienThi?.toLowerCase().includes(q) ||
          conv.khachHang?.hoten?.toLowerCase().includes(q) ||
          conv.khachHang?.lienHe?.toLowerCase().includes(q) ||
          conv.sanPham?.id?.toLowerCase().includes(q) ||
          conv.sanPham?.sku?.toLowerCase().includes(q) ||
          conv.sanPham?.name?.toLowerCase().includes(q) ||
          conv.donHangLienQuan?.madon?.toLowerCase().includes(q) ||
          conv.lyDoChuyen?.toLowerCase().includes(q) ||
          lastMsg.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (statusTab === 'CHO_NHAN_VIEN') {
          if (a.mucDoUuTien === 'GAP' && b.mucDoUuTien !== 'GAP') return -1;
          if (b.mucDoUuTien === 'GAP' && a.mucDoUuTien !== 'GAP') return 1;
        }
        return String(b.ngayCapNhat || '').localeCompare(String(a.ngayCapNhat || ''));
      });
  }, [conversations, statusTab, priorityFilter, topicFilter, searchTerm]);

  useEffect(() => {
    if (filteredList.length === 0) {
      setSelectedId(null);
      return;
    }
    const stillVisible = filteredList.some((c) => c.mahoithoai === selectedId);
    if (!stillVisible) {
      setSelectedId(filteredList[0].mahoithoai);
    }
  }, [filteredList, selectedId]);

  const selectedConv = useMemo(
    () => conversations.find((c) => c.mahoithoai === selectedId) || null,
    [conversations, selectedId]
  );

  useEffect(() => {
    if (detailScrollRef.current) {
      detailScrollRef.current.scrollTop = detailScrollRef.current.scrollHeight;
    }
  }, [selectedConv?.mahoithoai, selectedConv?.tinNhan?.length]);

  const hasFilters =
    Boolean(searchTerm.trim()) || priorityFilter !== 'ALL' || topicFilter !== 'ALL';

  const handleResetFilters = () => {
    setSearchTerm('');
    setPriorityFilter('ALL');
    setTopicFilter('ALL');
  };

  const handleClaim = async (conv) => {
    setBusyId(conv.mahoithoai);
    setNotice('');
    setActionError('');
    try {
      const res = await claimConversation(conv.mahoithoai);
      setNotice(`Đã tiếp nhận hội thoại ${conv.maHienThi} (${conv.khachHang.hoten}) bởi ${res.staffName}.`);
      setStatusTab('NHAN_VIEN_DANG_XU_LY');
      setSelectedId(conv.mahoithoai);
    } catch (err) {
      setActionError(err?.status === 409 ? 'Hội thoại đã thay đổi. Hãy làm mới danh sách.' : 'Không thể tiếp nhận hội thoại lúc này.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!selectedConv) return;
    const text = replyText.trim();
    if (!text) {
      setReplyError('Vui lòng nhập nội dung phản hồi cho khách hàng.');
      return;
    }
    setReplyError('');
    setActionError('');
    setBusyId(selectedConv.mahoithoai);
    try {
      await replyConversation(selectedConv.mahoithoai, text);
      setReplyText('');
      setNotice(`Đã gửi phản hồi cho hội thoại ${selectedConv.maHienThi}.`);
    } catch {
      setReplyError('Không thể gửi phản hồi. Vui lòng thử lại.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCloseConv = async (conv) => {
    setBusyId(conv.mahoithoai);
    setActionError('');
    try {
      await closeConversation(conv.mahoithoai);
      setNotice(`Đã hoàn tất và đóng hội thoại ${conv.maHienThi}.`);
    } catch {
      setActionError('Không thể đóng hội thoại. Hãy làm mới danh sách và thử lại.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReturnQueue = async (conv) => {
    setBusyId(conv.mahoithoai);
    setActionError('');
    try {
      await returnConversationToQueue(conv.mahoithoai);
      setNotice(`Đã trả hội thoại ${conv.maHienThi} về danh sách chờ.`);
      setStatusTab('CHO_NHAN_VIEN');
      setSelectedId(conv.mahoithoai);
    } catch {
      setActionError('Không thể trả hội thoại về danh sách chờ. Hãy làm mới và thử lại.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReopenConv = async (conv) => {
    setBusyId(conv.mahoithoai);
    setActionError('');
    try {
      await reopenConversation(conv.mahoithoai);
      setNotice(`Đã mở lại hội thoại ${conv.maHienThi} vào danh sách chờ.`);
      setStatusTab('CHO_NHAN_VIEN');
      setSelectedId(conv.mahoithoai);
    } catch {
      setActionError('Không thể mở lại hội thoại. Hãy làm mới danh sách và thử lại.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminLayout
      activeMenu="conversations"
      breadcrumb="HACT.  /  Vận hành cửa hàng  /  Hội thoại hỗ trợ"
    >
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Hội thoại hỗ trợ khách hàng</h1>
        </div>

        <div className="admin-header-actions">
          <span
            className="status-pill"
            style={
              chatbotEnabled
                ? { backgroundColor: '#eef6ef', color: '#1b5e20' }
                : { backgroundColor: '#fff8e1', color: '#8d6e00' }
            }
          >
            {chatbotEnabled ? 'Trợ lý AI: Đang bật' : 'Trợ lý AI: Tạm dừng'}
          </span>

          {user?.vaitro === 'QUAN_TRI' && (
            <Link to="/quan-tri/cau-hinh-chatbot" className="btn btn-secondary btn-sm">
              <SlidersHorizontal size={15} />
              <span>Cấu hình chatbot</span>
            </Link>
          )}

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={queueLoading}
            onClick={() => refreshConversations()}
          >
            <RefreshCw size={15} className={queueLoading ? 'chatbot-spin' : ''} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          className="notice-success-bar"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}
        >
          <span>{notice}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setNotice('')}>
            Đóng
          </button>
        </div>
      )}

      {(queueError || actionError) && (
        <div className="toast-banner" role="alert">
          <span>{actionError || 'Không thể tải danh sách hội thoại. Vui lòng làm mới để thử lại.'}</span>
        </div>
      )}


      <div className="white-card" style={{ gap: '14px' }}>
        <div className="filter-chips" role="tablist" aria-label="Lọc trạng thái hội thoại">
          <button
            type="button"
            role="tab"
            aria-selected={statusTab === 'CHO_NHAN_VIEN'}
            className={`chip-btn ${statusTab === 'CHO_NHAN_VIEN' ? 'active' : ''}`}
            onClick={() => setStatusTab('CHO_NHAN_VIEN')}
          >
            <Clock size={14} style={{ marginRight: '6px', verticalAlign: '-2px' }} />
            Chờ tiếp nhận ({counts.waiting})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={statusTab === 'NHAN_VIEN_DANG_XU_LY'}
            className={`chip-btn ${statusTab === 'NHAN_VIEN_DANG_XU_LY' ? 'active' : ''}`}
            onClick={() => setStatusTab('NHAN_VIEN_DANG_XU_LY')}
          >
            Đang xử lý ({counts.handling})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={statusTab === 'AI_DANG_XU_LY'}
            className={`chip-btn ${statusTab === 'AI_DANG_XU_LY' ? 'active' : ''}`}
            onClick={() => setStatusTab('AI_DANG_XU_LY')}
          >
            AI đang xử lý ({counts.ai})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={statusTab === 'DA_DONG'}
            className={`chip-btn ${statusTab === 'DA_DONG' ? 'active' : ''}`}
            onClick={() => setStatusTab('DA_DONG')}
          >
            Đã đóng ({counts.closed})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={statusTab === 'ALL'}
            className={`chip-btn ${statusTab === 'ALL' ? 'active' : ''}`}
            onClick={() => setStatusTab('ALL')}
          >
            Tất cả ({counts.all})
          </button>
        </div>

        <div className="conv-filter-bar">
          <div className="search-input-wrap" style={{ maxWidth: '100%' }}>
            <Search size={16} className="search-input-icon" />
            <input
              type="text"
              className="search-input"
              aria-label="Tìm hội thoại"
              placeholder="Tìm khách hàng, sản phẩm, đơn hàng hoặc tin nhắn…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            className="form-input"
            aria-label="Lọc mức độ ưu tiên"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="ALL">Tất cả mức ưu tiên</option>
            <option value="GAP">Cần hỗ trợ gấp</option>
            <option value="BINH_THUONG">Bình thường</option>
          </select>

          <select
            className="form-input"
            aria-label="Lọc theo chủ đề"
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
          >
            <option value="ALL">Tất cả chủ đề</option>
            {SUPPORT_TOPICS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button type="button" className="btn btn-secondary" onClick={handleResetFilters}>
              <RotateCcw size={15} />
              <span>Đặt lại</span>
            </button>
          )}
        </div>
      </div>

      {/* Không gian làm việc 3 cột theo Figma AI-04: Danh sách | Luồng chat | Ngữ cảnh đơn & SP */}
      <div className="conversations-workspace conversations-workspace--3col">
        <div className="white-card conv-queue-panel">
          <div className="conv-queue-head">
            <strong>Danh sách ({filteredList.length})</strong>
            <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
              {statusTab === 'CHO_NHAN_VIEN' ? 'Ưu tiên yêu cầu gấp' : 'Mới nhất'}
            </span>
          </div>

          {queueLoading ? (
            <p style={{ margin: '12px 0', color: 'var(--color-muted)', fontSize: '14px' }}>
              Đang tải dữ liệu hội thoại...
            </p>
          ) : queueError && !filteredList.length ? null : filteredList.length === 0 ? (
            <div className="empty-state-box" style={{ border: 'none', padding: '32px 16px' }}>
              <CheckCircle2 size={32} color="#1b5e20" />
              <h3 style={{ margin: 0, fontSize: '16px' }}>Không có hội thoại</h3>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-muted)' }}>
                {hasFilters
                  ? 'Thử xóa từ khóa hoặc đặt lại bộ lọc.'
                  : 'Hiện chưa có hội thoại nào trong trạng thái này.'}
              </p>
              {hasFilters && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleResetFilters}>
                  Đặt lại bộ lọc
                </button>
              )}
            </div>
          ) : (
            <div className="conv-queue-list">
              {filteredList.map((conv) => {
                const statusMeta =
                  CONVERSATION_STATUS_META[conv.trangthai] || CONVERSATION_STATUS_META.AI_DANG_XU_LY;
                const isSelected = conv.mahoithoai === selectedId;
                const latestMsg = conv.tinNhan?.[conv.tinNhan.length - 1];
                const isUrgent = conv.mucDoUuTien === 'GAP';
                const isBusy = busyId === conv.mahoithoai;

                return (
                  <div
                    key={conv.mahoithoai}
                    role="button"
                    tabIndex={0}
                    className={`conv-queue-item ${isSelected ? 'active' : ''}`}
                    onClick={() => setSelectedId(conv.mahoithoai)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedId(conv.mahoithoai);
                      }
                    }}
                  >
                    <div className="conv-queue-item-top">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <strong>{conv.maHienThi}</strong>
                        {isUrgent && <span className="conv-urgent-badge">Gấp</span>}
                        <span
                          className="status-pill"
                          style={{ ...statusMeta.style, padding: '2px 8px', fontSize: '11px' }}
                        >
                          {statusMeta.shortLabel}
                        </span>
                      </div>
                      <span className="conv-time-label">{formatRelativeTime(conv.ngayCapNhat)}</span>
                    </div>

                    <div className="conv-customer-row">
                      <strong>{conv.khachHang?.hoten}</strong>
                      <span>{conv.khachHang?.lienHe}</span>
                    </div>

                    <div className="conv-tags-row">
                      <span className="conv-topic-tag">{conv.chuDeLabel}</span>
                      {conv.sanPham && (
                        <span className="conv-product-tag">
                          {conv.sanPham.sku || conv.sanPham.id}
                        </span>
                      )}
                    </div>

                    <p className="conv-preview-text">
                      {conv.lyDoChuyen || latestMsg?.noidung || 'Chưa có tin nhắn'}
                    </p>

                    {conv.trangthai === 'CHO_NHAN_VIEN' && (
                      <div className="conv-item-quick-action">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={isBusy}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClaim(conv);
                          }}
                        >
                          <Headphones size={14} />
                          <span>{isBusy ? 'Đang tiếp nhận...' : 'Tiếp nhận ngay'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Cột giữa: Chi tiết nội dung chat & Form phản hồi */}
        <div className="white-card conv-detail-panel">
          {!selectedConv ? (
            <div className="empty-state-box" style={{ border: 'none', margin: 'auto' }}>
              <MessageSquare size={36} color="var(--color-muted)" />
              <h3 style={{ margin: 0 }}>Chọn một hội thoại để xem chi tiết</h3>
            </div>
          ) : (
            <>
              <div className="conv-detail-header">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h2 style={{ margin: 0, fontSize: '18px' }}>
                      {selectedConv.maHienThi} · {selectedConv.khachHang?.hoten}
                    </h2>
                    <span
                      className="status-pill"
                      style={
                        (CONVERSATION_STATUS_META[selectedConv.trangthai] || CONVERSATION_STATUS_META.AI_DANG_XU_LY)
                          .style
                      }
                    >
                      {(CONVERSATION_STATUS_META[selectedConv.trangthai] || CONVERSATION_STATUS_META.AI_DANG_XU_LY).label}
                    </span>
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--color-muted)', marginTop: '4px' }}>
                    <span>Liên hệ: {selectedConv.khachHang?.lienHe}</span>
                    {selectedConv.nhanVienTiepNhan && (
                      <span> · Phụ trách: <strong>{selectedConv.nhanVienTiepNhan}</strong></span>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {selectedConv.trangthai === 'CHO_NHAN_VIEN' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busyId === selectedConv.mahoithoai}
                      onClick={() => handleClaim(selectedConv)}
                    >
                      <Headphones size={15} />
                      <span>Tiếp nhận hội thoại</span>
                    </button>
                  )}

                  {selectedConv.trangthai === 'NHAN_VIEN_DANG_XU_LY' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={busyId === selectedConv.mahoithoai}
                        onClick={() => handleReturnQueue(selectedConv)}
                      >
                        Trả về chờ
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        disabled={busyId === selectedConv.mahoithoai}
                        onClick={() => handleCloseConv(selectedConv)}
                      >
                        <XCircle size={15} />
                        <span>Đóng hội thoại</span>
                      </button>
                    </>
                  )}

                  {selectedConv.trangthai === 'AI_DANG_XU_LY' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busyId === selectedConv.mahoithoai}
                      onClick={() => handleClaim(selectedConv)}
                    >
                      <Headphones size={15} />
                      <span>Can thiệp &amp; tiếp nhận</span>
                    </button>
                  )}

                  {selectedConv.trangthai === 'DA_DONG' && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={busyId === selectedConv.mahoithoai}
                      onClick={() => handleReopenConv(selectedConv)}
                    >
                      Mở lại hội thoại
                    </button>
                  )}
                </div>
              </div>

              {selectedConv.lyDoChuyen && (
                <div className="conv-reason-box">
                  <strong>Lý do chuyển nhân viên:</strong> {selectedConv.lyDoChuyen}
                </div>
              )}

              <div className="conv-messages-thread" ref={detailScrollRef}>
                {(selectedConv.tinNhan || []).map((msg) => {
                  if (msg.nguoigui === 'HE_THONG') {
                    return (
                      <div key={msg.id} className="chat-system-pill">
                        {msg.noidung} · {formatClockTime(msg.thoigian)}
                      </div>
                    );
                  }
                  const isStaff = msg.nguoigui === 'NHAN_VIEN';
                  const isCustomer = msg.nguoigui === 'KHACH_HANG';
                  return (
                    <div
                      key={msg.id}
                      className={`conv-msg-row ${
                        isStaff
                          ? 'conv-msg-row--staff'
                          : isCustomer
                          ? 'conv-msg-row--customer'
                          : 'conv-msg-row--ai'
                      }`}
                    >
                      <div className="conv-msg-meta">
                        <span>
                          {isStaff
                            ? selectedConv.nhanVienTiepNhan || 'Nhân viên HACT'
                            : isCustomer
                            ? selectedConv.khachHang?.hoten || 'Khách hàng'
                            : 'Trợ lý AI HACT'}
                        </span>
                        <span>{formatClockTime(msg.thoigian)}</span>
                      </div>
                      <div className="conv-msg-bubble">{msg.noidung}</div>
                    </div>
                  );
                })}
              </div>

              {selectedConv.trangthai === 'DA_DONG' ? (
                <div className="surface-card" style={{ padding: '12px 16px', fontSize: '13px', color: 'var(--color-muted)' }}>
                  Hội thoại đã được đóng. Nhấn <strong>Mở lại hội thoại</strong> để tiếp tục hỗ trợ khách.
                </div>
              ) : (
                <form className="conv-reply-box" onSubmit={handleSendReply}>
                  <div className="filter-chips">
                    {STAFF_QUICK_REPLIES.map((qr) => (
                      <button
                        key={qr.label}
                        type="button"
                        className="chat-mini-chip"
                        onClick={() => {
                          setReplyText(qr.text);
                          if (replyError) setReplyError('');
                        }}
                      >
                        {qr.label}
                      </button>
                    ))}
                  </div>

                  {replyError && <div className="field-error-text">{replyError}</div>}

                  <div className="conv-reply-row">
                    <textarea
                      className="form-input conv-reply-textarea"
                      rows={2}
                      placeholder={
                        selectedConv.trangthai === 'CHO_NHAN_VIEN'
                          ? 'Nhập phản hồi (gửi tin nhắn sẽ tự động tiếp nhận hội thoại)...'
                          : 'Nhập nội dung phản hồi gửi khách hàng...'
                      }
                      value={replyText}
                      onChange={(e) => {
                        setReplyText(e.target.value);
                        if (replyError) setReplyError('');
                      }}
                    />
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={busyId === selectedConv.mahoithoai}
                    >
                      <Send size={16} />
                      <span>{busyId === selectedConv.mahoithoai ? 'Đang gửi...' : 'Gửi phản hồi'}</span>
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>

        {/* Cột phải: Ngữ cảnh Khách hàng, Sản phẩm SKU & Đơn hàng thực từ MySQL (Figma AI-04) */}
        <div className="white-card conv-context-panel">
          {!selectedConv ? (
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-muted)' }}>
              Chưa chọn hội thoại.
            </p>
          ) : (
            <>
              <div className="conv-context-block">
                <div className="conv-context-title">
                  <User size={15} />
                  <span>Thông tin khách hàng</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Họ tên</span>
                  <span className="kv-val">{selectedConv.khachHang?.hoten}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">
                    <Phone size={12} style={{ marginRight: '4px', verticalAlign: '-1px' }} />
                    Liên hệ
                  </span>
                  <span className="kv-val">{selectedConv.khachHang?.lienHe}</span>
                </div>
                {selectedConv.khachHang?.email && (
                  <div className="kv-row">
                    <span className="kv-key">Email</span>
                    <span className="kv-val">{selectedConv.khachHang.email}</span>
                  </div>
                )}
              </div>

              <div className="conv-context-block">
                <div className="conv-context-title">
                  <ShoppingBag size={15} />
                  <span>Sản phẩm quan tâm</span>
                </div>
                {selectedConv.sanPham ? (
                  <div className="conv-product-card">
                    {selectedConv.sanPham.image && (
                      <img
                        src={selectedConv.sanPham.image}
                        alt={selectedConv.sanPham.name}
                        className="conv-product-thumb"
                      />
                    )}
                    <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <strong>
                        {selectedConv.sanPham.id} · {selectedConv.sanPham.name}
                      </strong>
                      {selectedConv.sanPham.sku && (
                        <span>
                          Mã biến thể: <strong>{selectedConv.sanPham.sku}</strong>
                          {[selectedConv.sanPham.color, selectedConv.sanPham.size].filter(Boolean).map(value => ` · ${value}`)}
                        </span>
                      )}
                      {selectedConv.sanPham.price != null && <span>Giá: <strong>{formatVND(selectedConv.sanPham.price)}</strong></span>}
                      {selectedConv.sanPham.stock != null && <span>Tồn kho: <strong>{selectedConv.sanPham.stock}</strong></span>}
                    </div>
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-muted)' }}>
                    Khách chưa gắn sản phẩm cụ thể trong phiên chat này.
                  </p>
                )}
              </div>

              <div className="conv-context-block">
                <div className="conv-context-title">
                  <Package size={15} />
                  <span>Đơn hàng liên quan</span>
                </div>
                {selectedConv.donHangLienQuan ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div className="kv-row">
                      <span className="kv-key">Mã đơn</span>
                      <span className="kv-val" style={{ fontWeight: 700 }}>
                        {selectedConv.donHangLienQuan.madon}
                      </span>
                    </div>
                    <div className="kv-row">
                      <span className="kv-key">Tổng tiền</span>
                      <span className="kv-val">{formatVND(selectedConv.donHangLienQuan.tongtien)}</span>
                    </div>
                    <div className="kv-row">
                      <span className="kv-key">Trạng thái</span>
                      <span
                        className="status-pill"
                        style={getOrderStatusStyle(selectedConv.donHangLienQuan.trangthaidon)}
                      >
                        {formatOrderStatusLabel(selectedConv.donHangLienQuan.trangthaidon)}
                      </span>
                    </div>
                    <div className="kv-row">
                      <span className="kv-key">Thanh toán</span>
                      <span
                        className="status-pill"
                        style={getPaymentStatusStyle(selectedConv.donHangLienQuan.trangthaithanhtoan)}
                      >
                        {formatPaymentStatusLabel(selectedConv.donHangLienQuan.trangthaithanhtoan)}
                      </span>
                    </div>
                    <Link
                      to={`/quan-tri/don-hang/${selectedConv.donHangLienQuan.madon}`}
                      className="btn btn-secondary btn-sm btn-full"
                    >
                      Mở chi tiết đơn hàng
                    </Link>
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-muted)' }}>
                    Chưa phát hiện mã đơn hàng liên quan.
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
