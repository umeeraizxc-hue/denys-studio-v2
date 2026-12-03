import { webhookHandler, handleMiniAppMessage, escapeHtml, sendMessage, editMessageText, answerCallbackQuery, notifyAdmin, userLabel } from '../../lib/telegram.js';

const MAIN_MENU = {
  inline_keyboard: [
    [{ text: '❓ Часті питання (FAQ)', callback_data: 'sup:faq' }],
    [{ text: '📦 Залишити звернення / заявку', callback_data: 'sup:ticket' }],
    [{ text: '🕒 Графік роботи та контакти', callback_data: 'sup:contacts' }],
  ],
};

export async function handleSupportUpdate(update, token) {
  if (update.callback_query) {
    const cq = update.callback_query;
    const chatId = cq.message.chat.id;
    const msgId = cq.message.message_id;
    const data = cq.data || '';
    await answerCallbackQuery(token, cq.id);

    if (data === 'sup:home') {
      return editMessageText(token, chatId, msgId, '👋 <b>Служба підтримки та прийому заявок.</b>\nОберіть потрібний розділ:', { reply_markup: MAIN_MENU });
    }
    if (data === 'sup:faq') {
      return editMessageText(token, chatId, msgId,
        `<b>❓ Часті питання:</b>\n\n` +
        `• <b>Доставка:</b> Нова Пошта по Україні за 1–2 дні, відправка в день замовлення до 17:00.\n` +
        `• <b>Оплата:</b> передплата або післяплата при отриманні.\n` +
        `• <b>Обмін / повернення:</b> протягом 14 днів без зайвих питань.`,
        { reply_markup: { inline_keyboard: [[{ text: '📦 Залишити звернення', callback_data: 'sup:ticket' }], [{ text: '← Назад у меню', callback_data: 'sup:home' }]] } }
      );
    }
    if (data === 'sup:contacts') {
      return editMessageText(token, chatId, msgId,
        `<b>🕒 Графік роботи та контакти:</b>\n\nПн–Сб: 09:00 – 20:00\nНд: 10:00 – 18:00\nМенеджер: @unorazer`,
        { reply_markup: { inline_keyboard: [[{ text: '← Назад у меню', callback_data: 'sup:home' }]] } }
      );
    }
    if (data === 'sup:ticket') {
      return editMessageText(token, chatId, msgId,
        `<b>📦 Нове звернення</b>\nОберіть тему або просто напишіть ваше питання наступним повідомленням у чат:`,
        {
          reply_markup: {
            inline_keyboard: [
              [{ text: '🚚 Статус доставки', callback_data: 'sup:topic:Доставка' }],
              [{ text: '🔄 Обмін / повернення', callback_data: 'sup:topic:Обмін' }],
              [{ text: '💬 Консультація менеджера', callback_data: 'sup:topic:Консультація' }],
              [{ text: '← Назад', callback_data: 'sup:home' }],
            ],
          },
        }
      );
    }
    if (data.startsWith('sup:topic:')) {
      const topic = data.replace('sup:topic:', '');
      const ticketId = '#' + Math.floor(1000 + Math.random() * 9000);
      await editMessageText(token, chatId, msgId,
        `✅ <b>Звернення ${ticketId} створено!</b>\nТема: ${topic}\n\nМенеджер уже бачить заявку і зв’яжеться з вами протягом 10 хвилин. Можете дописати деталі або номер замовлення просто сюди.`,
        { reply_markup: { inline_keyboard: [[{ text: '← Головне меню', callback_data: 'sup:home' }]] } }
      );
      await notifyAdmin(token,
        `🎫 <b>Новий тікет ${ticketId}</b>\n👤 ${userLabel(cq.from)}\n📌 Тема: ${topic}`,
        { reply_markup: { inline_keyboard: [[{ text: `✅ Взяти ${ticketId} в роботу`, callback_data: `sup:take:${ticketId}` }]] } }
      );
      return;
    }
    if (data.startsWith('sup:take:')) {
      const ticketId = data.replace('sup:take:', '');
      return editMessageText(token, chatId, msgId, `${cq.message.text}\n\n🟢 <b>Взято в роботу</b> (${userLabel(cq.from)})`);
    }
  }

  const msg = update.message;
  if (await handleMiniAppMessage(msg, token, 'barber-booking', 'BLADE Barbershop')) return;
  if (!msg || !msg.text) return;
  const chatId = msg.chat.id;

  if (/^\/start(?:@\w+)?$/.test(msg.text ?? '')) {
    return sendMessage(token, chatId,
      `👋 <b>Вітаємо в боті підтримки!</b>\nТут можна миттєво знайти відповіді на часті питання або створити звернення для менеджера.`,
      { reply_markup: MAIN_MENU }
    );
  }

  const ticketId = '#' + Math.floor(1000 + Math.random() * 9000);
  await sendMessage(token, chatId, `✅ Звернення <b>${ticketId}</b> передано менеджеру. Відповімо найближчим часом!`, { reply_markup: MAIN_MENU });
  await notifyAdmin(token,
    `🎫 <b>Нове звернення ${ticketId}</b>\n👤 ${userLabel(msg.from)}\n📝 ${escapeHtml(msg.text)}`,
    { reply_markup: { inline_keyboard: [[{ text: `✅ Взяти ${ticketId} в роботу`, callback_data: `sup:take:${ticketId}` }]] } }
  );
}

export default webhookHandler('support', 'BOT_SUPPORT_TOKEN', handleSupportUpdate);
