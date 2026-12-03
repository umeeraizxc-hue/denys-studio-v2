import { webhookHandler, handleMiniAppMessage, sendMessage, editMessageText, answerCallbackQuery, notifyAdmin, userLabel } from '../../lib/telegram.js';

export async function handleFunnelUpdate(update, token) {
  if (update.callback_query) {
    const cq = update.callback_query;
    const chatId = cq.message.chat.id;
    const msgId = cq.message.message_id;
    const data = cq.data || '';
    await answerCallbackQuery(token, cq.id);

    if (data === 'fn:guide') {
      return editMessageText(token, chatId, msgId,
        `📘 <b>Чек-лист: 5 точок росту заявок із сайту та Telegram</b>\n\n` +
        `1. Перший екран на телефоні має показувати оффер і кнопку без скролу.\n` +
        `2. Завантаження швидше 1.5 сек (чистий код без важких конструкторів).\n` +
        `3. Інтерактивний прорахунок або квіз піднімає конверсію в 1.5–2×.\n` +
        `4. Заявки падають миттєво в Telegram, а не губляться на пошті.\n` +
        `5. Простий наступний крок без 10 обов’язкових полів.\n\n` +
        `<b>Хочете розібрати ваш проєкт на безкоштовній 20-хв консультації?</b>`,
        {
          reply_markup: {
            inline_keyboard: [
              [{ text: '📅 Так, обрати зручний час', callback_data: 'fn:qual' }],
              [{ text: '⏳ Поки почитаю чек-лист', callback_data: 'fn:later' }],
            ],
          },
        }
      );
    }

    if (data === 'fn:later') {
      return editMessageText(token, chatId, msgId, '👍 Супер! Збережіть чек-лист, а коли будете готові до розбору — просто натисніть /start.');
    }

    if (data === 'fn:qual') {
      return editMessageText(token, chatId, msgId,
        `<b>Коротке питання перед записом:</b>\nЯка головна ціль на найближчий місяць?`,
        {
          reply_markup: {
            inline_keyboard: [
              [{ text: '🚀 Запустити продажі з реклами', callback_data: 'fn:slot:Продажі з реклами' }],
              [{ text: '🔄 Оновити старий сайт / воронку', callback_data: 'fn:slot:Оновлення сайту' }],
              [{ text: '🤖 Автоматизувати заявки в Telegram', callback_data: 'fn:slot:Автоматизація в TG' }],
            ],
          },
        }
      );
    }

    if (data.startsWith('fn:slot:')) {
      const goal = data.replace('fn:slot:', '');
      return editMessageText(token, chatId, msgId,
        `<b>Оберіть зручний слот для 20-хв розбору:</b>\nЦіль: ${goal}`,
        {
          reply_markup: {
            inline_keyboard: [
              [{ text: 'Завтра · 12:00', callback_data: `fn:book:${goal}|Завтра 12:00` }, { text: 'Завтра · 16:30', callback_data: `fn:book:${goal}|Завтра 16:30` }],
              [{ text: 'Післязавтра · 11:00', callback_data: `fn:book:${goal}|Післязавтра 11:00` }, { text: 'Післязавтра · 15:00', callback_data: `fn:book:${goal}|Післязавтра 15:00` }],
            ],
          },
        }
      );
    }

    if (data.startsWith('fn:book:')) {
      const [goal, slot] = data.replace('fn:book:', '').split('|');
      await editMessageText(token, chatId, msgId,
        `✅ <b>Консультацію заброньовано!</b>\n\n• Час: <b>${slot}</b>\n• Тема: ${goal}\n\nНадішлю нагадування та посилання за 15 хвилин до зустрічі.`
      );
      await notifyAdmin(token,
        `📅 <b>Новий запис на консультацію (Funnel Bot)</b>\n👤 ${userLabel(cq.from)}\n🎯 Ціль: ${goal}\n🕒 Слот: ${slot}`
      );
      return;
    }
  }

  const msg = update.message;
  if (await handleMiniAppMessage(msg, token, 'brew-order', 'BREW Coffee')) return;
  if (!msg || !msg.text) return;
  if (/^\/start(?:@\w+)?$/.test(msg.text ?? '')) {
    return sendMessage(token, msg.chat.id,
      `👋 <b>Привіт! Я підготував короткий чек-лист «5 точок росту заявок із сайту та Telegram».</b>\n\nНатисніть кнопку нижче, щоб отримати його миттєво:`,
      { reply_markup: { inline_keyboard: [[{ text: '📘 Отримати чек-лист безкоштовно', callback_data: 'fn:guide' }]] } }
    );
  }
}

export default webhookHandler('funnel', 'BOT_FUNNEL_TOKEN', handleFunnelUpdate);
