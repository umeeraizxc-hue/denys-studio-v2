import { webhookHandler, handleMiniAppMessage, escapeHtml, sendMessage, editMessageText, answerCallbackQuery, notifyAdmin, userLabel } from '../../lib/telegram.js';

const NICHES = { loc: 'Локальний бізнес / послуги', shop: 'Магазин / e-commerce', exp: 'Експерт / онлайн-школа', b2b: 'Студія / B2B' };
const TASKS = { land: ['Лендінг під рекламу', 3000], calc: ['Сайт із калькулятором / записом', 5500], app: ['Telegram Mini App / Каталог', 8000], bot: ['Telegram-бот під заявки', 5500] };
const TERMS = { fast: ['Терміново (2–3 дні)', 1000], std: ['Стандарт (4–6 днів)', 0], flex: ['Не горить (1–2 тижні)', 0] };

export async function handleQuizUpdate(update, token) {
  if (update.callback_query?.message) {
    const cq = update.callback_query;
    const chatId = cq.message.chat.id;
    const msgId = cq.message.message_id;
    const parts = (cq.data || '').split(':');
    await answerCallbackQuery(token, cq.id);

    if (parts[0] === 'q1') {
      const niche = parts[1];
      return editMessageText(token, chatId, msgId,
        `<b>Крок 2 / 4 · Що саме потрібно розробити?</b>\nНіша: ${NICHES[niche] || niche}`,
        {
          reply_markup: {
            inline_keyboard: [
              [{ text: '⚡ Лендінг під таргет', callback_data: `q2:${niche}:land` }],
              [{ text: '🧮 Сайт із калькулятором / записом', callback_data: `q2:${niche}:calc` }],
              [{ text: '📱 Telegram Mini App / Каталог', callback_data: `q2:${niche}:app` }],
              [{ text: '🤖 Telegram-бот під заявки', callback_data: `q2:${niche}:bot` }],
            ],
          },
        }
      );
    }

    if (parts[0] === 'q2') {
      const [, niche, task] = parts;
      return editMessageText(token, chatId, msgId,
        `<b>Крок 3 / 4 · Які бажані терміни запуску?</b>\nФормат: ${TASKS[task]?.[0] || task}`,
        {
          reply_markup: {
            inline_keyboard: [
              [{ text: '🔥 Терміново (2–3 дні)', callback_data: `q3:${niche}:${task}:fast` }],
              [{ text: '📅 Стандарт (4–6 днів)', callback_data: `q3:${niche}:${task}:std` }],
              [{ text: '🌿 Не горить (1–2 тижні)', callback_data: `q3:${niche}:${task}:flex` }],
            ],
          },
        }
      );
    }

    if (parts[0] === 'q3') {
      const [, niche, task, term] = parts;
      return editMessageText(token, chatId, msgId,
        `<b>Крок 4 / 4 · Чи є готові фото, тексти або дизайн?</b>`,
        {
          reply_markup: {
            inline_keyboard: [
              [{ text: '✅ Є фото / Instagram', callback_data: `q4:${niche}:${task}:${term}:yes` }],
              [{ text: '✍️ Потрібна допомога з нуля', callback_data: `q4:${niche}:${task}:${term}:no` }],
            ],
          },
        }
      );
    }

    if (parts[0] === 'q4') {
      const [, niche, task, term, mat] = parts;
      const base = (TASKS[task]?.[1] || 5000) + (TERMS[term]?.[1] || 0) + (mat === 'no' ? 500 : 0);
      const max = base + 2000;
      const summary =
        `<b>Готово! Ваш орієнтовний розрахунок:</b>\n\n` +
        `• Ніша: ${NICHES[niche]}\n` +
        `• Формат: ${TASKS[task]?.[0]}\n` +
        `• Термін: ${TERMS[term]?.[0]}\n` +
        `• Матеріали: ${mat === 'yes' ? 'Є фото / Instagram' : 'Зробимо з нуля'}\n\n` +
        `💰 <b>Орієнтовна вилка: ${base.toLocaleString('uk-UA')} – ${max.toLocaleString('uk-UA')} грн</b>\n\n` +
        `Натисніть кнопку нижче, щоб поділитися номером (або просто напишіть у чат ваш Instagram / зручний месенджер) — зафіксуємо точну ціну та зробимо прев’ю першого екрана.`;

      await editMessageText(token, chatId, msgId, summary);
      await sendMessage(token, chatId, 'Надішліть контакт одним дотиком 👇', {
        reply_markup: {
          keyboard: [[{ text: '📱 Поділитися номером', request_contact: true }]],
          resize_keyboard: true,
          one_time_keyboard: true,
        },
      });
      await notifyAdmin(token,
        `🔥 <b>Новий прорахунок · Quiz</b>\n👤 ${userLabel(cq.from)}\n• Ніша: ${NICHES[niche]}\n• Формат: ${TASKS[task]?.[0]}\n• Вилка: ${base}–${max} грн`
      );
      return;
    }
  }

  const msg = update.message;
  if (await handleMiniAppMessage(msg, token, 'drop-store', 'DROP Store')) return;
  if (!msg) return;
  const chatId = msg.chat.id;

  if (msg.contact) {
    await sendMessage(token, chatId, '✅ <b>Дякую! Контакт отримано.</b>\nНапишу вам найближчим часом, щоб узгодити деталі та прев’ю.', {
      reply_markup: { remove_keyboard: true },
    });
    await notifyAdmin(token,
      `📞 <b>Новий контакт · Quiz</b>\n👤 ${userLabel(msg.from)}\n📱 Телефон: <code>${escapeHtml(msg.contact.phone_number)}</code>`
    );
    return;
  }

  if (/^\/start(?:@\w+)?$/.test(msg.text ?? '')) {
    return sendMessage(token, chatId,
      `👋 <b>Привіт! Розрахуйте вартість сайту, Mini App або бота за 30 секунд.</b>\n\n<b>Крок 1 / 4 · Яка у вас ніша бізнесу?</b>`,
      {
        reply_markup: {
          inline_keyboard: [
            [{ text: '📍 Локальний бізнес / послуги', callback_data: 'q1:loc' }],
            [{ text: '🛍 Магазин / e-commerce', callback_data: 'q1:shop' }],
            [{ text: '🎓 Експерт / онлайн-школа', callback_data: 'q1:exp' }],
            [{ text: '💼 Студія / B2B', callback_data: 'q1:b2b' }],
          ],
        },
      }
    );
  }

  if (msg.text) {
    await sendMessage(token, chatId, '✅ Повідомлення передано менеджеру! Якщо хочете пройти квіз заново — натисніть /start.', {
      reply_markup: { remove_keyboard: true },
    });
    await notifyAdmin(token, `💬 <b>Повідомлення · Quiz</b>\n👤 ${userLabel(msg.from)}\n📝 ${escapeHtml(msg.text)}`);
  }
}

export default webhookHandler('quiz', 'BOT_QUIZ_TOKEN', handleQuizUpdate);
