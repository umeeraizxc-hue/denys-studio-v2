import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleQuizUpdate } from '../api/bots/quiz.js';
import { handleSupportUpdate } from '../api/bots/support.js';
import { handleFunnelUpdate } from '../api/bots/funnel.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

const which = process.argv[2] || 'quiz';
const map = {
  quiz: { token: process.env.BOT_QUIZ_TOKEN, fn: handleQuizUpdate },
  support: { token: process.env.BOT_SUPPORT_TOKEN, fn: handleSupportUpdate },
  funnel: { token: process.env.BOT_FUNNEL_TOKEN, fn: handleFunnelUpdate },
};

const bot = map[which];
if (!bot || !bot.token) {
  console.error(`Укажи токен в .env для "${which}" (запуск: node BOTS/run-local.mjs quiz|support|funnel)`);
  process.exit(1);
}

console.log(`Polling started for "${which}" bot... (Ctrl+C to stop)`);
await fetch(`https://api.telegram.org/bot${bot.token}/deleteWebhook`);

let offset = 0;
while (true) {
  try {
    const res = await fetch(`https://api.telegram.org/bot${bot.token}/getUpdates?timeout=25&offset=${offset}`);
    const data = await res.json();
    if (data.ok && Array.isArray(data.result)) {
      for (const u of data.result) {
        offset = u.update_id + 1;
        await bot.fn(u, bot.token);
      }
    }
  } catch (err) {
    console.error('Polling error:', err.message);
    await new Promise(r => setTimeout(r, 2000));
  }
}
