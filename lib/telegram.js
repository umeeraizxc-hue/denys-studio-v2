import { timingSafeEqual } from 'node:crypto';

export async function tgApi(token, method, payload = {}) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({ ok: false }));
  if (!data.ok) {
    console.error(`[TG ${method}]`, data.description || res.statusText);
  }
  return data;
}

export const sendMessage = (token, chat_id, text, extra = {}) =>
  tgApi(token, 'sendMessage', { chat_id, text, parse_mode: 'HTML', ...extra });

export const editMessageText = (token, chat_id, message_id, text, extra = {}) =>
  tgApi(token, 'editMessageText', { chat_id, message_id, text, parse_mode: 'HTML', ...extra });

export const answerCallbackQuery = (token, callback_query_id, text = '') =>
  tgApi(token, 'answerCallbackQuery', { callback_query_id, text });

export function escapeHtml(value) {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export function userLabel(from = {}) {
  const name = [from.first_name, from.last_name].filter(Boolean).join(' ') || 'Клієнт';
  const handle = from.username ? `@${from.username}` : `ID: ${from.id}`;
  return escapeHtml(`${name} (${handle})`);
}

export async function notifyAdmin(token, text, extra = {}) {
  const adminId = process.env.ADMIN_CHAT_ID;
  if (!adminId) return;
  await sendMessage(token, adminId, text, extra);
}

export function webhookHandler(name, tokenKey, handleUpdate) {
  return async (req, res) => {
    const token = process.env[tokenKey];
    const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
    if (req.method === 'GET') return res.status(200).json({ ok: true, bot: name, configured: Boolean(token && secret) });
    if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
    if (!token || !secret) return res.status(503).json({ error: 'bot setup required' });

    const received = Buffer.from(String(req.headers['x-telegram-bot-api-secret-token'] ?? ''));
    const expected = Buffer.from(secret);
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
      return res.status(401).json({ error: 'unauthorized' });
    }

    if (!req.body || typeof req.body !== 'object') return res.status(400).json({ error: 'invalid update' });

    try {
      await handleUpdate(req.body, token);
      return res.status(200).json({ ok: true });
    } catch {
      console.error(`Telegram update failed for ${name}`);
      return res.status(500).json({ error: 'update failed' });
    }
  };
}

export async function handleMiniAppMessage(msg, token, app, title) {
  if (!msg || msg.chat?.type !== 'private') return false;
  if (/^\/app(?:@\w+)?$/.test(msg.text ?? '') || msg.text === '/start miniapp') {
    const base = process.env.PUBLIC_BASE_URL;
    if (!base) {
      await sendMessage(token, msg.chat.id, 'Посилання на застосунок ще налаштовується.');
      return true;
    }
    const url = new URL(`/miniapps/${app}?via=keyboard`, base).href;
    await sendMessage(token, msg.chat.id, `Відкрийте ${title} кнопкою під полем повідомлення.`, {
      reply_markup: { keyboard: [[{ text: title, web_app: { url } }]], resize_keyboard: true },
    });
    return true;
  }

  if (!msg.web_app_data) return false;
  let payload;
  try {
    payload = JSON.parse(msg.web_app_data.data);
  } catch {
    return true;
  }
  if (payload?.app !== app) return true;
  await sendMessage(token, msg.chat.id, `Тестовий сценарій ${title} завершено.`, {
    reply_markup: { remove_keyboard: true },
  });
  return true;
}
