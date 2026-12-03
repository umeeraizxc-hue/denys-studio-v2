import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

const base = new URL(process.env.PUBLIC_BASE_URL);
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
if (base.protocol !== 'https:' || !/^[A-Za-z0-9_-]{1,256}$/.test(secret ?? '')) {
  throw new Error('Set an HTTPS PUBLIC_BASE_URL and a valid TELEGRAM_WEBHOOK_SECRET.');
}
const bots = [
  ['quiz', process.env.BOT_QUIZ_TOKEN],
  ['support', process.env.BOT_SUPPORT_TOKEN],
  ['funnel', process.env.BOT_FUNNEL_TOKEN],
];

for (const [name, token] of bots) {
  if (!token) {
    console.error(`Пропущено ${name}: токен відсутній`);
    process.exitCode = 1;
    continue;
  }
  const url = new URL(`/api/bots/${name}`, base).href;
  const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, secret_token: secret, allowed_updates: ['message', 'callback_query'] }),
  });
  const data = await res.json();
  console.log(`${data.ok ? '✅' : '❌'} ${name} → ${url}`, data.description || '');
  if (!data.ok) process.exitCode = 1;
}
