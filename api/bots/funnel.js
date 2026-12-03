import { webhookHandler, handleMiniAppMessage, sendMessage, editMessageText, answerCallbackQuery, notifyAdmin, userLabel } from '../../lib/telegram.js';

const GOALS = {
  sales: { title: 'Продажі з реклами', button: 'Запустити продажі з реклами' },
  site: { title: 'Оновлення сайту', button: 'Оновити сайт або воронку' },
  tg: { title: 'Автоматизація в Telegram', button: 'Автоматизувати заявки в Telegram', legacyTitle: 'Автоматизація в TG' },
};
const SLOTS = [['12:00', '16:30'], ['11:00', '15:00']];
const kyivClock = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const kyivDay = new Intl.DateTimeFormat('uk-UA', {
  timeZone: 'Europe/Kyiv', day: 'numeric', month: 'long',
});

function kyivDateTime(now = new Date()) {
  const parts = Object.fromEntries(kyivClock.formatToParts(now).map(({ type, value }) => [type, value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

function consultationDays(today) {
  const first = new Date(`${today}T12:00:00Z`);
  return SLOTS.map((times, day) => {
    const date = new Date(first);
    date.setUTCDate(date.getUTCDate() + day + 1);
    return { key: date.toISOString().slice(0, 10), label: kyivDay.format(date), times };
  });
}

export async function handleFunnelUpdate(update, token) {
  if (update.callback_query?.message) {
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
            inline_keyboard: Object.entries(GOALS).map(([key, goal]) => [{
              text: goal.button, callback_data: `fn:slot:${key}`,
            }]),
          },
        }
      );
    }

    if (data.startsWith('fn:slot:')) {
      const requested = data.slice('fn:slot:'.length);
      const goal = Object.entries(GOALS).find(([key, value]) =>
        [key, value.title, value.legacyTitle].includes(requested));
      if (!goal) return;
      const [key, { title }] = goal;
      const days = consultationDays(kyivDateTime().date);
      return editMessageText(token, chatId, msgId,
        `<b>Оберіть час для 20-хвилинної консультації.</b>\nЦіль: ${title}\nЧас за Києвом.`,
        {
          reply_markup: {
            inline_keyboard: days.map(day => day.times.map(time => ({
              text: `${day.label} · ${time}`,
              callback_data: `fn:book:${key}:${day.key}:${time}`,
            }))),
          },
        }
      );
    }

    if (data.startsWith('fn:book:')) {
      const selection = /^fn:book:(sales|site|tg):(\d{4}-\d{2}-\d{2}):(\d{2}:\d{2})$/.exec(data);
      const now = kyivDateTime();
      if (!selection || !SLOTS.flat().includes(selection[3]) || `${selection[2]}T${selection[3]}` <= `${now.date}T${now.time}`) {
        return sendMessage(token, chatId, 'Оберіть свіжий час через /start. Цей слот уже недоступний.');
      }

      const [, key, date, time] = selection;
      const slot = `${kyivDay.format(new Date(`${date}T12:00:00Z`))} о ${time} за Києвом`;
      const topic = GOALS[key].title;
      await notifyAdmin(token,
        `📅 <b>Запит на консультацію · Booking</b>\n👤 ${userLabel(cq.from)}\nЦіль: ${topic}\nЧас: ${slot}`
      );
      return editMessageText(token, chatId, msgId,
        `✅ <b>Запит на консультацію надіслано.</b>\n\nЧас: <b>${slot}</b>\nТема: ${topic}\n\nЧас узгодимо в чаті.`
      );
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
