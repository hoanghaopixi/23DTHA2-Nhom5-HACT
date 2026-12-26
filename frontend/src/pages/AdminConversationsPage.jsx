import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Headphones,
  MessageSquare,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  UserCheck,
  XCircle,
} from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import { useChatbot } from '../context/ChatbotContext';
import {
  CONVERSATION_STATUS_META,
  STAFF_QUICK_REPLIES,
  SUPPORT_TOPICS,
} from '../data/chatbotMockData';
import { formatVND } from '../utils/format';

function formatRelativeTime(iso) {
  if (!iso) return '--';
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return '--';
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return 'Vừa xong';
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} giờ trước`;
  const dt = new Date(iso);
  return `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

function formatClockTime(iso) {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
}

const SENDER_LABELS = {
  KHACH_HANG: 'Khách hàng',
  CHATBOT_AI: 'Trợ lý AI',
  NHAN_VIEN: 'Nhân viên HACT',
  HE_THONG: 'Hệ thống',
};

// HN5-1219: Tạo danh sách hội thoại chờ (Khu vực Nhân viên & Quản trị viên: /quan-tri/hoi-thoai)
export default function AdminConversationsPage() {
  const {
    conversations,
    queueLoading,
    queueError,
    queueIsMock,
    chatbotEnabled,
    toggleMockChatbotStatus,
    refreshConversations,
    claimConversation,
    replyConversation,
    closeConversation,
    returnConversationToQueue,
    reopenConversation,
    resetMockConversations,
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
  const detailScrollRef = useRef(null);

  useEffect(() => {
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
          conv.sanPham?.name?.toLowerCase().includes(q) ||
          conv.lyDoChuyen?.toLowerCase().includes(q) ||
          lastMsg.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        // Trong hàng chờ ưu tiên: hội thoại Gấp lên đầu, sau đó mới nhất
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
    try {
      const res = await claimConversation(conv.mahoithoai);
      setNotice(`Đã tiếp nhận hội thoại ${conv.maHienThi} (${conv.khachHang.hoten}) bởi ${res.staffName}.`);
      setStatusTab('NHAN_VIEN_DANG_XU_LY');
      setSelectedId(conv.mahoithoai);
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
    setBusyId(selectedConv.mahoithoai);
    try {
      await replyConversation(selectedConv.mahoithoai, text);
      setReplyText('');
      setNotice(`Đã gửi phản hồi cho hội thoại ${selectedConv.maHienThi}.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleCloseConv = (conv) => {
    closeConversation(conv.mahoithoai);
    setNotice(`Đã đánh dấu hoàn tất và đóng hội thoại ${conv.maHienThi}.`);
  };

  const handleReturnQueue = (conv) => {
    returnConversationToQueue(conv.mahoithoai);
    setNotice(`Đã trả hội thoại ${conv.maHienThi} về danh sách chờ.`);
    setStatusTab('CHO_NHAN_VIEN');
    setSelectedId(conv.mahoithoai);
  };

  const handleReopenConv = (conv) => {
    reopenConversation(conv.mahoithoai);
    setNotice(`Đã mở lại hội thoại ${conv.maHienThi} vào danh sách chờ.`);
    setStatusTab('CHO_NHAN_VIEN');
    setSelectedId(conv.mahoithoai);
  };

  return (
    <AdminLayout
      activeMenu="conversations"
      breadcrumb="HACT.  /  Vận hành cửa hàng  /  Danh sách hội thoại chờ"
    >
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Danh sách hội thoại chờ</h1>
          <p style={{ margin: '4px 0 0', fontSize: '14px', color: 'var(--color-muted)' }}>
            Tiếp nhận yêu cầu chuyển hội thoại từ Chatbot AI và hỗ trợ khách hàng trực tiếp
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => toggleMockChatbotStatus(!chatbotEnabled)}
            title="Chuyển trạng thái mô phỏng Chatbot AI trên toàn cửa hàng (HN5-1218)"
          >
            {chatbotEnabled ? <PauseCircle size={15} /> : <PlayCircle size={15} />}
            <span>{chatbotEnabled ? 'AI: Đang bật' : 'AI: Đang tạm dừng'}</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={queueLoading}
            onClick={refreshConversations}
          >
            <RefreshCw size={15} className={queueLoading ? 'chatbot-spin' : ''} />
            <span>Làm mới</span>
          </button>

          {queueIsMock && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                resetMockConversations();
                setNotice('Đã khôi phục bộ dữ liệu hội thoại giả lập ban đầu.');
              }}
            >
              <RotateCcw size={15} />
              <span>Khôi phục mẫu</span>
            </button>
          )}
        </div>
      </div>

      {queueIsMock && (
        <div className="chatbot-mock-banner">
          <strong>Chế độ dữ liệu giả lập Frontend (Mock Data):</strong> Backend chưa bật endpoint{' '}
          <code>GET /api/quan-tri/hoi-thoai</code>. Mọi yêu cầu chuyển nhân viên gửi từ trang sản phẩm hoặc widget chat đều tự động xuất hiện ngay tại danh sách chờ này.
        </div>
      )}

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

      {queueError && (
        <div className="toast-banner" role="alert">
          <span>{queueError}</span>
        </div>
      )}

      {/* 4 ô KPI đồng bộ giao diện AdminOrdersPage */}
      <div className="kpi-grid-4">
        <div className="kpi-card">
          <span className="kpi-label">Chờ nhân viên tiếp nhận</span>
          <span className="kpi-value">{counts.waiting} hội thoại</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Nhân viên đang hỗ trợ</span>
          <span className="kpi-value">{counts.handling} hội thoại</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">AI đang tự động xử lý</span>
          <span className="kpi-value">{counts.ai} hội thoại</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Đã hoàn tất &amp; đóng</span>
          <span className="kpi-value">{counts.closed} hội thoại</span>
        </div>
      </div>

      {/* Bộ lọc trạng thái, tìm kiếm, ưu tiên và chủ đề */}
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
              placeholder="Tìm mã hội thoại, tên khách, SĐT, mã sản phẩm hoặc nội dung..."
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

      {/* Khu vực làm việc 2 cột: Danh sách hội thoại chờ <-> Chi tiết & Phản hồi */}
      <div className="conversations-workspace">
        {/* Cột trái: Hàng đợi hội thoại */}
        <div className="white-card conv-queue-panel">
          <div className="conv-queue-head">
            <strong>
              Danh sách ({filteredList.length})
            </strong>
            <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
              {statusTab === 'CHO_NHAN_VIEN' ? 'Ưu tiên hội thoại gấp lên đầu' : 'Mới cập nhật nhất'}
            </span>
          </div>

          {queueLoading ? (
            <p style={{ margin: '12px 0', color: 'var(--color-muted)', fontSize: '14px' }}>
              Đang tải danh sách hội thoại chờ...
            </p>
          ) : filteredList.length === 0 ? (
            <div className="empty-state-box" style={{ border: 'none', padding: '32px 16px' }}>
              <CheckCircle2 size={32} color="#1b5e20" />
              <h3 style={{ margin: 0, fontSize: '16px' }}>
                {statusTab === 'CHO_NHAN_VIEN'
                  ? 'Không có hội thoại nào đang chờ tiếp nhận'
                  : 'Không có hội thoại khớp bộ lọc'}
              </h3>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-muted)' }}>
                {hasFilters
                  ? 'Thử xóa từ khóa hoặc đặt lại bộ lọc để xem thêm.'
                  : 'Tất cả yêu cầu của khách hàng trong mục này đã được xử lý.'}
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
                  CONVERSATION_STATUS_META[conv.trangthai] || CONVERSATION_STATUS_META.CHO_NHAN_VIEN;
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
                          {conv.sanPham.id} · {conv.sanPham.name}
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
                          <span>{isBusy ? 'Đang nhận...' : 'Tiếp nhận ngay'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Cột phải: Chi tiết hội thoại & Khung trả lời của nhân viên */}
        <div className="white-card conv-detail-panel">
          {!selectedConv ? (
            <div className="empty-state-box" style={{ border: 'none', padding: '56px 20px' }}>
              <MessageSquare size={36} color="var(--color-muted)" />
              <h3 style={{ margin: 0, fontSize: '18px' }}>Chọn một hội thoại để xem chi tiết</h3>
              <p style={{ margin: 0, fontSize: '14px', color: 'var(--color-muted)' }}>
                Lịch sử tin nhắn với Chatbot AI, thông tin sản phẩm khách đang xem và khung trả lời sẽ hiển thị tại đây.
              </p>
            </div>
          ) : (
            <>
              <div className="conv-detail-header">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h2 style={{ margin: 0, fontSize: '20px' }}>
                      {selectedConv.khachHang?.hoten}
                    </h2>
                    <span className="conv-code-tag">{selectedConv.maHienThi}</span>
                    {selectedConv.mucDoUuTien === 'GAP' && (
                      <span className="conv-urgent-badge">Cần hỗ trợ gấp</span>
                    )}
                    <span
                      className="status-pill"
                      style={{
                        ...(CONVERSATION_STATUS_META[selectedConv.trangthai]?.style || {}),
                        padding: '3px 10px',
                        fontSize: '12px',
                      }}
                    >
                      {CONVERSATION_STATUS_META[selectedConv.trangthai]?.label || selectedConv.trangthai}
                    </span>
                  </div>
                  <div className="conv-detail-submeta">
                    <span>Liên hệ: <strong>{selectedConv.khachHang?.lienHe}</strong></span>
                    {selectedConv.khachHang?.email && (
                      <span>Email: {selectedConv.khachHang.email}</span>
                    )}
                    <span>Chủ đề: {selectedConv.chuDeLabel}</span>
                    {selectedConv.nhanVienTiepNhan && (
                      <span>
                        Phụ trách: <strong>{selectedConv.nhanVienTiepNhan}</strong>
                      </span>
                    )}
                  </div>
                </div>

                <div className="conv-detail-actions">
                  {selectedConv.trangthai === 'CHO_NHAN_VIEN' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busyId === selectedConv.mahoithoai}
                      onClick={() => handleClaim(selectedConv)}
                    >
                      <UserCheck size={15} />
                      <span>Tiếp nhận hội thoại</span>
                    </button>
                  )}

                  {selectedConv.trangthai === 'AI_DANG_XU_LY' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busyId === selectedConv.mahoithoai}
                      onClick={() => handleClaim(selectedConv)}
                    >
                      <Headphones size={15} />
                      <span>Can thiệp hỗ trợ</span>
                    </button>
                  )}

                  {selectedConv.trangthai === 'NHAN_VIEN_DANG_XU_LY' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleReturnQueue(selectedConv)}
                      >
                        <Clock size={14} />
                        <span>Trả về hàng chờ</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleCloseConv(selectedConv)}
                      >
                        <CheckCircle2 size={14} />
                        <span>Hoàn tất &amp; Đóng</span>
                      </button>
                    </>
                  )}

                  {selectedConv.trangthai === 'DA_DONG' && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleReopenConv(selectedConv)}
                    >
                      <RotateCcw size={14} />
                      <span>Mở lại hội thoại</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Thẻ sản phẩm khách đang xem + lý do chuyển */}
              {(selectedConv.sanPham || selectedConv.lyDoChuyen) && (
                <div className="conv-context-strip">
                  {selectedConv.sanPham && (
                    <div className="conv-context-product">
                      <img
                        src={selectedConv.sanPham.image || '/images/ao-somi-poplin-trang.png'}
                        alt={selectedConv.sanPham.name}
                        className="conv-context-img"
                      />
                      <div>
                        <strong>
                          {selectedConv.sanPham.id} · {selectedConv.sanPham.name}
                        </strong>
                        <div style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                          {selectedConv.sanPham.sku && `${selectedConv.sanPham.sku} · `}
                          {selectedConv.sanPham.color}/{selectedConv.sanPham.size}
                          {selectedConv.sanPham.price
                            ? ` · ${formatVND(selectedConv.sanPham.price)}`
                            : ''}
                        </div>
                        <Link
                          to={`/san-pham/${selectedConv.sanPham.id}`}
                          className="link-inline-btn"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}
                        >
                          <span>Xem trang sản phẩm</span>
                          <ExternalLink size={12} />
                        </Link>
                      </div>
                    </div>
                  )}

                  {selectedConv.lyDoChuyen && (
                    <div className="conv-handoff-reason">
                      <span className="conv-handoff-reason-label">Nội dung yêu cầu hỗ trợ:</span>
                      <p style={{ margin: '2px 0 0', fontSize: '13px' }}>{selectedConv.lyDoChuyen}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Nội dung lịch sử hội thoại */}
              <div className="conv-transcript" ref={detailScrollRef}>
                {(selectedConv.tinNhan || []).map((msg) => {
                  if (msg.nguoigui === 'HE_THONG') {
                    return (
                      <div key={msg.id} className="chat-system-pill">
                        {msg.noidung} · {formatClockTime(msg.thoigian)}
                      </div>
                    );
                  }
                  const isStaff = msg.nguoigui === 'NHAN_VIEN';
                  const isAi = msg.nguoigui === 'CHATBOT_AI';
                  return (
                    <div
                      key={msg.id}
                      className={`chat-msg-row ${isStaff ? 'chat-msg-row--user' : 'chat-msg-row--bot'}`}
                    >
                      <div className="chat-msg-sender">
                        {SENDER_LABELS[msg.nguoigui] || msg.nguoigui}
                        <span className="chat-msg-time">{formatClockTime(msg.thoigian)}</span>
                      </div>
                      <div
                        className={`chat-bubble ${
                          isStaff
                            ? 'chat-bubble--user'
                            : isAi
                            ? 'chat-bubble--ai-log'
                            : 'chat-bubble--bot'
                        }`}
                      >
                        {msg.noidung}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Khung phản hồi của nhân viên */}
              {selectedConv.trangthai === 'DA_DONG' ? (
                <div className="conv-closed-bar">
                  <XCircle size={16} />
                  <span>Hội thoại này đã đóng. Bấm &ldquo;Mở lại hội thoại&rdquo; nếu cần tiếp tục hỗ trợ khách.</span>
                </div>
              ) : selectedConv.trangthai === 'CHO_NHAN_VIEN' ? (
                <div className="conv-claim-prompt">
                  <span>
                    Hội thoại đang ở hàng chờ. Bấm <strong>Tiếp nhận hội thoại</strong> để gán về bạn và bắt đầu trả lời khách hàng.
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={busyId === selectedConv.mahoithoai}
                    onClick={() => handleClaim(selectedConv)}
                  >
                    <UserCheck size={15} />
                    <span>Tiếp nhận ngay</span>
                  </button>
                </div>
              ) : (
                <form className="conv-reply-box" onSubmit={handleSendReply} noValidate>
                  <div className="conv-quick-replies">
                    {STAFF_QUICK_REPLIES.map((tpl) => (
                      <button
                        key={tpl.label}
                        type="button"
                        className="chat-mini-chip"
                        title={tpl.text}
                        onClick={() => {
                          setReplyText(tpl.text);
                          setReplyError('');
                        }}
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>

                  <div className="conv-reply-row">
                    <input
                      type="text"
                      className="form-input"
                      placeholder={`Nhập phản hồi gửi tới ${selectedConv.khachHang?.hoten}...`}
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
                      <Send size={15} />
                      <span>Gửi phản hồi</span>
                    </button>
                  </div>

                  {replyError && (
                    <span
                      className="field-error-text"
                      role="alert"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      <AlertCircle size={13} />
                      <span>{replyError}</span>
                    </span>
                  )}
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
