/**
 * Telegram Tips Bot (Transparent & Compliant)
 * -------------------------------------------------
 * Features:
 * - /start with inline menu
 * - Two simulated forecasts: "Avant match" and "Gagnants" for FIFA eGaming (fictional fixtures)
 * - Promo code flow (RAFA727) with clear disclosure + affiliate button
 * - "Coupon" generator (text snippet) with unique ID and chosen market
 * - MongoDB optional logging of users & clicks (can be disabled)
 * - Express keepalive endpoint for uptime pings
 *
 * IMPORTANT ETHICS NOTE:
 * - This bot does NOT promise guaranteed wins, bonuses, or hacks.
 * - It clearly labels forecasts as simulations for entertainment.
 * - It discloses affiliate nature before sending any link.
 */

require('dotenv').config();
const { Telegraf, Markup } = require('telegraf');
const express = require('express');
const crypto = require('crypto');

// Optional: MongoDB logging
let mongoClient = null;
let colUsers = null;
let colEvents = null;

(async () => {
  if (process.env.MONGO_URL) {
    try {
      const { MongoClient } = await import('mongodb');
      mongoClient = new MongoClient(process.env.MONGO_URL);
      await mongoClient.connect();
      const db = mongoClient.db(process.env.MONGO_DB || 'tipsbot');
      colUsers = db.collection('users');
      colEvents = db.collection('events');
      console.log('MongoDB connected');
    } catch (e) {
      console.warn('MongoDB disabled:', e.message);
    }
  }
})();

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
if (!BOT_TOKEN) {
  console.error('Missing TELEGRAM_BOT_TOKEN in .env');
  process.exit(1);
}

const bot = new Telegraf(BOT_TOKEN);

// ---- Sample simulated tips (FIFA eGaming) ----
const SIM_FIXTURES = [
  { home: 'FIFA eGaming - Realx', away: 'FIFA eGaming - Barxa' },
  { home: 'FIFA eGaming - Parisx', away: 'FIFA eGaming - Manchx' },
  { home: 'FIFA eGaming - Juventx', away: 'FIFA eGaming - Milax' },
  { home: 'FIFA eGaming - Chelx', away: 'FIFA eGaming - Liverx' },
];

function randFloat(min, max, d=2){
  return parseFloat((Math.random()*(max-min)+min).toFixed(d));
}

function generateAvantMatchSet(){
  // Markets like 1X2 / Over-Under in a simulated fashion
  return SIM_FIXTURES.map(f => ({
    label: `${f.home} vs ${f.away}`,
    tips: [
      `1X2 → ${Math.random()<0.5? 'Home':'Away'} @${randFloat(1.6, 2.8)}`,
      `Over 2.5 → @${randFloat(1.7, 2.3)}`,
      `Both teams to score → ${Math.random()<0.5? 'Yes':'No'} @${randFloat(1.6, 2.1)}`,
    ]
  }));
}

function generateWinnersSet(){
  // A "winners" recap (fictional outcomes) – clearly marked as simulation
  return SIM_FIXTURES.map(f => ({
    label: `${f.home} vs ${f.away}`,
    tips: [
      `FT Winner → ${Math.random()<0.5? f.home : f.away} (simulation)` ,
      `Total goals → ${[2,3,4][Math.floor(Math.random()*3)]} (simulation)`,
    ]
  }));
}

function couponText(type){
  const id = crypto.randomBytes(4).toString('hex').toUpperCase();
  return [
    `🎟️ COUPON #${id}`,
    `Type: ${type}`,
    `Discipline: FIFA eGaming (simulation)`,
    `Promo code: RAFA727`,
    `Note: Contenu fictif à but divertissement. Aucun gain garanti.`,
  ].join('\n');
}

// ---- UI Builders ----
const mainMenu = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('📊 Pronostics (Avant match)', 'avant'),
  ],
  [
    Markup.button.callback('🏆 Résultats gagnants (Simulation)', 'winners'),
  ],
  [
    Markup.button.callback('🎟️ Obtenir un coupon', 'coupon_menu'),
  ],
  [
    Markup.button.callback('ℹ️ Avertissement / Conditions', 'disclaimer'),
  ],
]);

const couponMenu = () => Markup.inlineKeyboard([
  [Markup.button.callback('Avant match → Générer coupon', 'coupon_avant')],
  [Markup.button.callback('Gagnants → Générer coupon', 'coupon_winners')],
  [Markup.button.callback('⬅️ Retour', 'back_home')],
]);

const affiliateMenu = () => Markup.inlineKeyboard([
  [Markup.button.url('✅ Continuer (lien sponsorisé)', affiliateUrl())],
  [Markup.button.callback('⬅️ Retour', 'back_home')],
]);

function affiliateUrl(){
  // Place your real affiliate link here, with code propagation if available
  const base = process.env.AFFILIATE_URL || 'https://example.com/aff?src=bot';
  // Append promo code RAFA727 when relevant
  const url = new URL(base);
  if (!url.searchParams.has('code')) url.searchParams.set('code', 'RAFA727');
  return url.toString();
}

// ---- Bot Handlers ----
bot.start(async (ctx) => {
  const name = [ctx.from.first_name, ctx.from.last_name].filter(Boolean).join(' ');
  const uid = ctx.from.id;
  try {
    if (colUsers) {
      await colUsers.updateOne(
        { uid },
        { $set: { uid, name, username: ctx.from.username, lang: ctx.from.language_code, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
        { upsert: true }
      );
    }
  } catch {}

  await ctx.reply(
    `Salut ${name || 'parieur'} 👋\n\n`+
    `Bienvenue sur le bot de pronostics *simulation* FIFA eGaming. `+
    `Aucun gain garanti. Lien sponsorisé clairement indiqué avant redirection.`,
    { parse_mode: 'Markdown', ...mainMenu() }
  );
});

bot.action('avant', async (ctx) => {
  const set = generateAvantMatchSet();
  let msg = '📊 *Avant match* — FIFA eGaming (simulation)\n\n';
  set.forEach((m, i) => {
    msg += `*${i+1}.* ${m.label}\n` + m.tips.map(t => `• ${t}`).join('\n') + '\n\n';
  });
  await ctx.editMessageText(msg, { parse_mode: 'Markdown', ...mainMenu() });
});

bot.action('winners', async (ctx) => {
  const set = generateWinnersSet();
  let msg = '🏆 *Résultats gagnants* — Simulation récap\n\n';
  set.forEach((m, i) => {
    msg += `*${i+1}.* ${m.label}\n` + m.tips.map(t => `• ${t}`).join('\n') + '\n\n';
  });
  await ctx.editMessageText(msg, { parse_mode: 'Markdown', ...mainMenu() });
});

bot.action('coupon_menu', async (ctx) => {
  await ctx.editMessageText(
    '🎟️ Choisis le type de coupon à générer:\n\n' +
    '• Avant match (marchés 1X2 / Over / BTTS)\n' +
    '• Gagnants (récap simulation)\n\n' +
    'Le coupon inclura le *code promo RAFA727*.',
    { parse_mode: 'Markdown', ...couponMenu() }
  );
});

bot.action('coupon_avant', async (ctx) => {
  const text = couponText('Avant match');
  await ctx.answerCbQuery('Coupon (Avant match) généré');
  await ctx.reply(text);
  // After coupon, disclose affiliate option
  await ctx.reply(
    '🔗 *Option sponsorisée* — Si tu veux soutenir le bot :\n' +
    'Utilise notre lien affilié (code *RAFA727* appliqué).\n' +
    'Aucun gain garanti, jeu responsable. 18+.',
    { parse_mode: 'Markdown', ...affiliateMenu() }
  );
  try { if (colEvents) await colEvents.insertOne({ t: 'coupon_avant', uid: ctx.from.id, at: new Date() }); } catch {}
});

bot.action('coupon_winners', async (ctx) => {
  const text = couponText('Gagnants (simulation)');
  await ctx.answerCbQuery('Coupon (Gagnants) généré');
  await ctx.reply(text);
  await ctx.reply(
    '🔗 *Option sponsorisée* — Tu peux ouvrir le partenaire avec le code *RAFA727* pré-rempli.',
    { parse_mode: 'Markdown', ...affiliateMenu() }
  );
  try { if (colEvents) await colEvents.insertOne({ t: 'coupon_winners', uid: ctx.from.id, at: new Date() }); } catch {}
});

bot.action('disclaimer', async (ctx) => {
  await ctx.editMessageText(
    '⚠️ *Avertissement / Conditions*\n\n' +
    '• Contenu *fictif* et *simulation* (FIFA eGaming).\n' +
    '• Aucune promesse de gains, aucun hack.\n' +
    '• Lien affilié clairement signalé, code *RAFA727*.\n' +
    '• Jeu responsable, 18+. Vérifie la légalité dans ton pays.',
    { parse_mode: 'Markdown', ...mainMenu() }
  );
});

bot.action('back_home', async (ctx) => {
  await ctx.editMessageText('Menu principal :', { ...mainMenu() });
});

bot.on('callback_query', async (ctx, next) => {
  // generic analytics
  try { if (colEvents) await colEvents.insertOne({ t: 'cb', data: ctx.update.callback_query.data, uid: ctx.from.id, at: new Date() }); } catch {}
  return next();
});

bot.launch().then(() => console.log('Bot started')).catch(console.error);

// ---- Keepalive server ----
const app = express();
app.get('/', (_, res) => res.status(200).send('OK - TipsBot running'));
app.get('/health', (_, res) => res.json({ ok: true, ts: Date.now() }));
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('HTTP on :' + PORT));

// Graceful stop
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
