import test from 'node:test';
import assert from 'node:assert/strict';
import { mapServerMessageList, normalizeCards } from '../src/utils/chatbotHistory.js';

const card = { id: 'SM01', name: 'Sơ mi', price: 100000, stock: 2, image: '/images/SM01.jpg' };
const bot = { matinnhan: 7, nguoigui: 'CHATBOT_AI', noidung: 'SM01 SM02' };
const cards = (messages, scope, id, latest) => mapServerMessageList(messages, scope, id, latest).map(m => m.recommendedProducts);

test('card destinations are internal, ids are unique, sold-out cards are omitted', () => {
  const result = normalizeCards([card, card, { ...card, id: 'SM03', stock: 0 }, { ...card, id: '../x' }, { id: 'SM02' }]);
  assert.deepEqual(result, [{ ...card, url: '/san-pham/SM01' }]);
});

test('only explicit cards survive restoration for their message and conversation owner', () => {
  const store = new Map();
  globalThis.sessionStorage = { getItem: k => store.get(k), setItem: (k,v) => store.set(k,v) };
  const original = cards([bot], 'account:1', 42, [card]);
  const staff = { ...bot, matinnhan: 8, nguoigui: 'NHAN_VIEN' };
  assert.deepEqual(cards([bot,staff], 'account:1', 42), [...original, []]);
  assert.deepEqual(cards([bot], 'account:2', 42), [[]]);
  assert.deepEqual(cards([bot], 'account:1', 43), [[]]);
  assert.deepEqual(cards([{ ...bot, matinnhan: 9 }], 'guest:abc', 42), [[]]);
  assert.deepEqual(cards([bot], 'account:1', 42, []), [[]]);
  assert.deepEqual(cards([bot], 'account:1', 42), [[]]);
});
