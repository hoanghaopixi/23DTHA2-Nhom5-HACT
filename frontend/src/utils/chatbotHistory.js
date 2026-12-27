function mapServerSender(nguoigui) {
  switch (String(nguoigui || '').toUpperCase()) {
    case 'KHACH_HANG':
      return 'USER';
    case 'NHAN_VIEN':
      return 'STAFF';
    case 'HE_THONG':
      return 'SYSTEM';
    case 'CHATBOT_AI':
    case 'CHATBOT':
    case 'AI':
    case 'BOT':
      return 'BOT';
    default:
      return 'SYSTEM';
  }
}

// Only explicit API cards are recommendations. History GET may omit them; associate
// validated snapshots with server message IDs, never with matching words in a reply.
export function normalizeCards(cards) {
  const result = new Map();
  for (const raw of Array.isArray(cards) ? cards : []) {
    const id = String(raw?.id || raw?.mamau || '').trim();
    if (!/^[A-Za-z0-9_-]{1,20}$/.test(id) || !raw.name || result.has(id)) continue;
    const number = (v) => v != null && v !== '' && Number.isFinite(+v) && +v >= 0 ? +v : null;
    const stock = number(raw.stock);
    if (!(stock > 0)) continue;
    const src = String(raw.image || '').trim();
    const image = /^(?:https?:\/\/|\/(?![\/\\])|(?:\.\/)?[a-z0-9_-]+\/)/i.test(src) && !src.includes('\\') ? src : '';
    result.set(id, { id, name: String(raw.name), image, price: number(raw.price), stock, url: `/san-pham/${id}` });
  }
  return [...result.values()];
}

export function mapServerMessageList(list, scope, convId, latestCards) {
  const items = Array.isArray(list) ? list : [];
  const key = `hact_chat_cards:${scope}:${convId}`;
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(key)) || {}; } catch { /* storage unavailable */ }
  const next = {};
  const mapped = items.map((m, idx) => {
    const sender = mapServerSender(m.nguoigui);
    const id = m.matinnhan ?? m.id;
    const cards = sender === 'BOT' ? normalizeCards(m.sanPhamGoiY ??
      (idx === items.length - 1 ? latestCards : undefined) ?? saved[id]) : [];
    if (id != null && cards.length) next[id] = cards;
    return { id: id ?? `srv-msg-${idx}`, sender, text: m.noidung || '',
      recommendedProducts: cards, timestamp: m.thoigian };
  });
  try { if (convId) sessionStorage.setItem(key, JSON.stringify(next)); } catch { /* optional cache */ }
  return mapped;
}

