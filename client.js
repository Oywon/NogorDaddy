import '@fontsource/hind-siliguri/bengali-500.css';
import '@fontsource/hind-siliguri/bengali-700.css';
import '@fontsource/baloo-da-2/bengali-800.css';
import '@fontsource/lilita-one/latin-400.css';
import './style.css';
import {
  Bot,
  Users,
  Globe,
  LogIn,
  BookOpen,
  Settings,
  Trophy,
  Volume2,
  VolumeX,
  ChevronRight,
  ChevronLeft,
  Play,
  X,
  Home,
  Copy,
  Check,
  Plus,
  Minus,
  Dices,
  ArrowRightLeft,
  Send,
  Smile,
  MessageCircle,
  History,
  Store,
  HandCoins,
  Landmark,
  Clock,
  Mic,
  MicOff,
  Flag,
  LogOut,
  Pause,
  RotateCcw,
  ZoomIn,
  User,
  Eye,
  House,
  Gavel,
  Crown,
  MapPin,
  FastForward,
  Coins,
  Languages,
  Menu,
  Ticket,
  NotebookTabs,
} from 'lucide';
import {
  colors,
  tokens,
  board,
  plots,
  bands,
  groups,
  levels,
  economy as E,
  modes,
  quickRounds,
  food,
  foodArt,
  decks,
} from './data.js';
import {
  game,
  settings,
  actor,
  act,
  bot,
  timeout,
  owned,
  worth,
  rank,
  rent,
  cost,
  full,
  bidMin,
  runningTax,
  value,
  maintenance,
  canBankrupt,
} from './engine.js';
import { restoreLocal, schema } from './saves.js';
import {
  configureVoice,
  micMuted,
  muteMic,
  talking,
  initSound,
  sound,
  ambience,
  leaveVoice,
  toggleVoice,
  signal,
  syncVoice,
} from './audio.js';
const $ = (s) => document.querySelector(s),
  app = $('#app'),
  popup = $('#popup');
popupSafeInit();
function popupSafeInit() {
  popup.addEventListener('close', () => {
    if ($('#toast')) document.body.append($('#toast'));
  });
}
const load = (key, fallback) => {
  try {
    const data = JSON.parse(localStorage.getItem('nd-' + key)) ?? fallback;
    if (key === 'token' && (!Number.isInteger(data) || data < 0 || data >= tokens.length)) return fallback;
    if (key === 'name' && typeof data !== 'string') return fallback;
    if (key === 'stats')
      return Array.isArray(data)
        ? data.filter(
            (h) =>
              Number.isSafeInteger(h?.id) &&
              Number.isSafeInteger(h.turns) &&
              Number.isSafeInteger(h.worth) &&
              (!h.medals ||
                (Array.isArray(h.medals) && h.medals.every((p) => p && typeof p.awards === 'string'))),
          )
        : [];
    return data;
  } catch {
    return fallback;
  }
};
const save = (key, obj) => {
  try {
    localStorage.setItem('nd-' + key, JSON.stringify(obj));
  } catch {
    toast('সেভ করা যায়নি|Storage unavailable');
  }
};
const opts = {
  master: 85,
  environment: 34,
  speed: 1,
  lang: 0,
  music: 22,
  effects: 55,
  voice: 75,
  theme: 0,
  lite: false,
  skip: false,
  ...load('settings', {}),
};
if (![0, 1].includes(opts.lang)) opts.lang = 0;
if (![1, 2].includes(opts.speed)) opts.speed = 1;
if (!Number.isInteger(opts.theme) || opts.theme < 0 || opts.theme > 5) opts.theme = 0;
for (const key of ['master', 'music', 'effects', 'environment', 'voice', 'lastVolume']) {
  if (!Number.isInteger(opts[key]) || opts[key] < 0 || opts[key] > 100) opts[key] = 50;
}
const tr = (s) => (typeof s === 'string' ? (s.split('|')[opts.lang] ?? s.split('|')[0]) : s);
const num = (v) => String(v).replace(/\d/g, (d) => (opts.lang ? d : '০১২৩৪৫৬৭৮৯'[d]));
const tk = (v) => (v < 0 ? '−' : '') + '৳' + num(Math.abs(v).toLocaleString('en-US'));
const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const icon = (i, size = 20) =>
  i
    ? '<svg aria-hidden="true" width="' +
      size +
      '" height="' +
      size +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' +
      i[2]
        .map(
          ([tag, attrs]) =>
            '<' +
            tag +
            ' ' +
            Object.entries(attrs)
              .map(([k, v]) => k + '="' + v + '"')
              .join(' ') +
            '/>',
        )
        .join('') +
      '</svg>'
    : '';
const btn = (action, label, i, style = '', disabled = false, tip = label) =>
  '<button type="button" data-do="' +
  action +
  '" class="' +
  style +
  '" aria-label="' +
  esc(tr(tip)) +
  '" title="' +
  esc(tr(tip)) +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  icon(i) +
  (label ? '<span>' + esc(tr(label)) + '</span>' : '') +
  '</button>';
const circle = (action, i, tip, disabled = false) => btn(action, '', i, 'circle', disabled, tip);
const art = (key, cls = '', big = false, alt = '') =>
  '<img class="' +
  cls +
  '" src="assets/' +
  key +
  (big ? '' : '-mini') +
  '.webp" alt="' +
  esc(tr(alt)) +
  '" draggable="false">';
const logo = () =>
  '<span class="logo"><svg viewBox="0 0 430 175" role="img" aria-label="' +
  tr('নগরপতি|Nogorpoti') +
  '"><path d="M22 103Q50 54 110 51L173 47 215 26 257 47 320 51Q380 54 408 103L386 134Q340 128 310 150L215 167 120 150Q90 128 44 134Z" fill="#073f38" stroke="#ffdc72" stroke-width="7"/><path d="M181 46L172 14 198 28 215 5 232 28 258 14 249 46Z" fill="#ffbd34" stroke="#713414" stroke-width="4"/><circle cx="215" cy="31" r="7" fill="#e32745"/><text x="215" y="120" text-anchor="middle" textLength="325" lengthAdjust="spacingAndGlyphs" font-size="' +
  (opts.lang ? 69 : 90) +
  '" fill="#ffcd50" stroke="#733416" stroke-width="5" paint-order="stroke">' +
  tr('নগরপতি|Nogorpoti') +
  '</text><path d="M126 136Q166 139 202 148L215 137 228 148Q264 139 304 136L215 158Z" fill="#f64448"/></svg></span>';
const input = (id, value = '', placeholder = '', extra = '') =>
  '<input id="' +
  id +
  '" value="' +
  esc(value) +
  '" placeholder="' +
  esc(tr(placeholder)) +
  '" ' +
  extra +
  '>';
const select = (id, list, value) =>
  '<select id="' +
  id +
  '">' +
  list
    .map(
      ([v, s]) =>
        '<option value="' +
        v +
        '" ' +
        (String(v) === String(value) ? 'selected' : '') +
        '>' +
        esc(tr(s)) +
        '</option>',
    )
    .join('') +
  '</select>';
const field = (label, inner) => '<label>' + tr(label) + inner + '</label>';
const avatars = ['p4', 'p5', 'p3', 'p11', 'p10', 'p6'];
let screen = 'home',
  mode = 'solo',
  g = null,
  players = [],
  config = settings(),
  editing = 0,
  room = null,
  uid = null,
  ws = null,
  session = null,
  stopSharing = null,
  shareStatus = '',
  chat = [],
  muted = new Set(),
  retry,
  deadline = 0,
  paused = false,
  animating = false,
  animTimer,
  botTimer,
  toastTimer,
  tab = 'log',
  panel = '',
  lastReport = '',
  chatDraft = '',
  invite = new URLSearchParams(location.search).get('room') || '';
const online = () => !!room;
const peerMatch = () => online() && session?.viaPeer && room.capacity !== 6;
const publicGame = 'https://oywon.github.io/NogorDaddy/';
const me = () => room?.people.find((p) => p.uid === uid);
const host = () => room?.host === uid;
const observer = () => me()?.watch;
const localId = () => (online() ? g.players.findIndex((p) => p.uid === uid) : mode === 'solo' ? 0 : actor(g));
const mine = () => g && actor(g) === localId() && !g.players[actor(g)].bot && g.phase !== 'over';
const free = () =>
  !paused && mine() && !g.trade && !g.auction && ['roll', 'end', 'buy', 'debt'].includes(g.phase);
const short = () => opts.lite || opts.skip || matchMedia('(prefers-reduced-motion: reduce)').matches;
function toast(msg) {
  const el = $('#toast');
  (popup.open ? popup : document.body).append(el);
  el.textContent = tr(msg);
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3100);
}
function modal(title, html, cls = '') {
  popup.className = cls;
  if ($('#toast')) document.body.append($('#toast'));
  popup.innerHTML =
    '<header><h2>' + esc(tr(title)) + '</h2>' + circle('close', X, 'বন্ধ করুন|Close') + '</header>' + html;
  popup.querySelector('h2').id = 'dialog-title';
  popup.setAttribute('aria-labelledby', 'dialog-title');
  if (!popup.open) popup.showModal();
  else popup.querySelector('button')?.focus({ preventScroll: true });
  popup.scrollTop = 0;
}
function appearance() {
  document.documentElement.style.setProperty('--pace', String(1 / opts.speed));
  document.documentElement.lang = opts.lang ? 'en' : 'bn';
  document.body.className = 'theme' + opts.theme + (short() ? ' still' : '') + (opts.lite ? ' lite' : '');
  ambience(screen === 'home' ? null : opts.theme === 2 ? 'rain' : screen === 'lobby' ? 'market' : 'boat');
}
function render() {
  appearance();
  if (screen === 'home') home();
  else if (screen === 'lobby') lobby();
  else match();
}
function tools() {
  return (
    '<div class="tools">' +
    btn('language', opts.lang ? 'বাংলা' : 'EN', Globe, 'pill') +
    circle('mute', opts.master ? Volume2 : VolumeX, 'শব্দ|Sound') +
    circle('settings', Settings, 'সেটিংস|Settings') +
    '</div>'
  );
}
function readSession() {
  try {
    const item = JSON.parse(sessionStorage.getItem('nd-session'));
    if (item && /^[A-F0-9]{8}$/.test(item.code) && typeof item.secret === 'string' && item.secret)
      return {
        code: item.code,
        secret: item.secret,
        viaPeer: item.viaPeer === true,
        share: item.share === true,
      };
  } catch {
    // A disabled or malformed tab store must not block local play.
  }
  return null;
}
function rememberSession(item) {
  try {
    if (item) sessionStorage.setItem('nd-session', JSON.stringify(item));
    else sessionStorage.removeItem('nd-session');
  } catch {
    if (item) toast('রিফ্রেশ করলে আসন হারাবেন।|Reloading will lose this seat.');
  }
}
function home() {
  const resume = load('save', null) || readSession();
  const choice = (key, title, i, css) =>
    '<button class="choice ' +
    css +
    '" data-do="' +
    key +
    '"><b>' +
    icon(i, 26) +
    '</b><span>' +
    tr(title) +
    '</span>' +
    icon(ChevronRight, 24) +
    '</button>';
  app.innerHTML =
    '<section class="scenery home"><div class="sun"></div>' +
    tools() +
    '<div class="menu">' +
    logo() +
    '<h1>' +
    tr('ঘুরে বেড়াও বাংলাদেশ, গড়ে তোলো তোমার সাম্রাজ্য!|Travel Bangladesh and build your empire!') +
    '</h1><nav>' +
    (resume ? choice('continue', 'খেলা চালিয়ে যান|Continue game', Play, 'yellow') : '') +
    choice('solo', 'কম্পিউটারের সাথে খেলুন|Play vs computer', Bot, resume ? 'green' : 'yellow') +
    choice('local', 'একসাথে খেলুন|Local multiplayer', Users, 'green') +
    choice('create', 'অনলাইন রুম তৈরি করুন|Create online room', Globe, 'green') +
    choice('join', 'রুমে যোগ দিন|Join a room', LogIn, 'cream') +
    '</nav><div class="links">' +
    btn('help', 'খেলার নিয়ম|How to play', BookOpen) +
    btn('profile', 'পরিচয়|Profile', User) +
    btn('stats', 'পরিসংখ্যান|Statistics', Trophy) +
    '</div></div></section>';
}
const lessons = [
  ['p12', 'কীভাবে এগোবেন?|How do you move?', 'দুটি পাশা ফেলুন|Roll two dice', 'ব্যবসা বিক্রি|Sell a shop'],
  [
    'l0',
    'ভাড়া পেতে কী করবেন?|How do you collect rent?',
    'বন্ধক দিন|Take a mortgage',
    'বিনিয়োগ কিনুন|Buy a site',
  ],
  [
    's1',
    'তিনটি সক্রিয় ঘর এক দলে হলে?|Three active sites in one group?',
    'দ্বিগুণ ভাড়া|Double rent',
    'কর নেই|No tax',
  ],
  [
    's3',
    'ব্যবসার ধাপ বাড়ালে?|What happens when upgrading?',
    'সব খরচ শেষ|Expenses stop',
    'ভাড়া ও খরচ বাড়ে|Rent and upkeep rise',
  ],
  [
    'p22',
    'কেনা ছেড়ে দিলে অন্যরা কী করতে পারেন?|What can others do after you decline?',
    'নিলামে দর দিন|Bid at auction',
    'বেতন নিন|Collect salary',
  ],
  ['p1', 'দাম পছন্দ নয়?|Disagree with an offer?', 'পাশা ফেলুন|Roll again', 'পাল্টা প্রস্তাব দিন|Counteroffer'],
  [
    'p23',
    'দেনা হলে কী করবেন?|How can you cover debt?',
    'বন্ধক বা বিক্রি|Mortgage or sell',
    'পালা শেষ|End turn',
  ],
  [
    'p14',
    'দেউলিয়া কখন?|When are you bankrupt?',
    'নগদ কম হলেই|As soon as cash runs low',
    'সব বিক্রিতেও ঘাটতি|Even selling everything falls short',
  ],
  [
    'p0',
    'শেষ রাউন্ডে জয়ী কে?|Who wins at the round limit?',
    'সর্বোচ্চ সম্পদের মালিক|Highest net worth',
    'সবচেয়ে বেশি চাল|Most turns',
  ],
];
function lesson(i) {
  if (i === lessons.length) return modal('অভিনন্দন|Well played', btn('close', 'শেষ|Finish', Check, 'primary'));
  const [key, prompt, ...options] = lessons[i];
  modal(
    'অনুশীলন|Practice',
    '<p>' +
      num(i + 1) +
      ' / ' +
      num(lessons.length) +
      '</p>' +
      art(key, 'demo') +
      '<h3>' +
      tr(prompt) +
      '</h3>' +
      options.map((s, j) => btn('answer:' + i + ':' + j, s, null, 'wide')).join(''),
  );
}
function help() {
  modal(
    'খেলার নিয়ম|How to play',
    btn('practice', 'অনুশীলন করুন|Practice', Play, 'primary wide') +
      '<div class="guide">' +
      [
        [
          'p12',
          'পাশা ছুড়ে ঘুরুন। যাত্রা শুরু পার হলে বেতন পাবেন। পালা শেষ করতে বোতাম চাপুন।|Roll to move. Crossing Start earns a salary. Use End turn after your actions.',
        ],
        [
          'l0',
          'জায়গা কিনলে অন্য কেউ সেখানে থামলেই আপনি স্বয়ংক্রিয়ভাবে ভাড়া পাবেন। সব দাম কাল্পনিক। না কিনলে অন্যরা নিলামে অংশ নেবে।|Buy a site to collect rent automatically when another player lands there. All prices are fictional. Declining a purchase opens an auction for others.',
        ],
        [
          's1',
          'নিজের ঘর চাপলে বাড়ি বা খাবারের দোকান বানাতে পারবেন। এক রঙের ৩টি সক্রিয় ব্যবসায় ভাড়া দ্বিগুণ।|Tap your investment to add a house or upgrade a shop. Hold all three active sites of a colour to double rent.',
        ],
        [
          'p22',
          'বন্ধকে ভাড়া বন্ধ। ছাড়াতে ১০% বেশি দিন। বিক্রিতে ৮০% ফেরত থেকে ঋণ বাদ যায়। দেনা হলে নিজেই বিক্রি, বন্ধক বা লেনদেন বেছে নিন। অক্ষম হলে দেউলিয়া ঘোষণা করুন।|Mortgages stop rent. Pay 10% extra to redeem. Sales return 80% less debt. Choose what to sell, mortgage or trade to cover debt. Declare bankruptcy if insolvent.',
        ],
        [
          'p20',
          'যাতায়াতের ঘরে ভাড়া দিয়ে অন্য স্টেশনে যান। শর্টকাটে বেতন নেই। এক পালায় একটি বিনিময় প্রস্তাব দিন।|Pay to travel between stations without a salary. Offer one trade per turn.',
        ],
        [
          'p16',
          'শেষ রাউন্ডে নগদ ও সম্পদের মোট মূল্য যার বেশি সে জেতে। সমতায় নগদ, তাও সমান হলে যৌথ জয়। টিকে থাকার খেলায় আয়কর বাড়ে, শেষজন জেতে।|Highest net worth wins at the round limit. Cash breaks ties. Exact ties share victory. Survival raises income tax over time until one player remains.',
        ],
        [
          'p10',
          'সময় শেষ হলে স্বয়ংক্রিয় চাল হবে। স্থানীয় খেলায় সক্রিয় খেলোয়াড়কে ডিভাইস দিন।|Expired decisions run automatically. Pass the device to the highlighted player in local play.',
        ],
      ]
        .map(([key, s]) => '<p>' + art(key) + tr(s) + '</p>')
        .join('') +
      '</div>',
  );
}
function preferences() {
  modal(
    'সেটিংস|Settings',
    '<div class="form">' +
      field(
        'ভাষা|Language',
        select(
          'language',
          [
            [0, 'বাংলা'],
            [1, 'English'],
          ],
          opts.lang,
        ),
      ) +
      field(
        'পরিবেশ|Scenery',
        select(
          'theme',
          ['দিন|Day', 'রাত|Night', 'বর্ষা|Monsoon', 'পহেলা বৈশাখ|Boishakh', 'ঈদ|Eid', 'শীত|Winter'].map(
            (s, i) => [i, s],
          ),
          opts.theme,
        ),
      ) +
      field(
        'গতি|Speed',
        select(
          'speed',
          [
            [1, 'স্বাভাবিক|Normal'],
            [2, 'দ্রুত|Fast'],
          ],
          opts.speed,
        ),
      ) +
      ['master', 'music', 'effects', 'environment', 'voice']
        .map((key, i) =>
          field(
            ['সকল শব্দ|Master', 'সংগীত|Music', 'শব্দ|Effects', 'পরিবেশের শব্দ|Ambience', 'কথা|Voice'][i],
            input(key, opts[key], '', 'type="range" min="0" max="100"'),
          ),
        )
        .join('') +
      ['skip', 'lite']
        .map((k, i) =>
          field(
            ['অ্যানিমেশন বাদ|Skip animation', 'হালকা গ্রাফিক্স|Light graphics'][i],
            '<input id="' + k + '" type="checkbox" ' + (opts[k] ? 'checked' : '') + '>',
          ),
        )
        .join('') +
      '</div>' +
      btn('close', 'ঠিক আছে|Done', Check, 'primary wide'),
  );
}
function newPlayer(i) {
  const bn = ['আপনি', 'মেঘ', 'দিয়া', 'রবি', 'রূপা', 'নীল'],
    en = ['You', 'Megh', 'Diya', 'Robi', 'Rupa', 'Nil'];
  return {
    name:
      i === 0
        ? load('name', opts.lang ? 'You' : 'আপনি')
        : mode === 'solo'
          ? (opts.lang ? en : bn)[i]
          : tr('খেলোয়াড় |Player ') + num(i + 1),
    bot: mode === 'solo' && i ? 2 : 0,
    token: i === 0 ? load('token', 0) : i === load('token', 0) ? 0 : i,
    color: i,
    avatar: i,
  };
}
function setup(kind) {
  mode = kind;
  screen = 'lobby';
  editing = 0;
  players = [newPlayer(0), newPlayer(1)];
  config = settings();
  render();
}
function avatar(p) {
  return '<span class="avatar" style="--color:' + colors[p.color] + '">' + art(avatars[p.avatar]) + '</span>';
}
function person(p, i) {
  return (
    '<div class="person ' +
    (!online() && i === editing ? 'chosen' : '') +
    '" ' +
    (!online() ? 'data-do="edit:' + i + '" tabindex="0" role="button"' : '') +
    '>' +
    avatar(p) +
    '<strong>' +
    esc(p.name) +
    (p.uid === uid ? ' • ' + tr('আমি|me') : '') +
    '</strong>' +
    art('p' + p.token, 'tiny') +
    (online() ? (p.uid === room.host ? icon(Crown) : '') : p.bot ? icon(Bot) : icon(User)) +
    (online()
      ? '<small>' +
        (p.online ? (p.ready ? icon(Check) : '…') : '○') +
        '</small>' +
        (host() && p.uid !== uid ? circle('kick:' + p.uid, X, 'সরান|Remove') : '')
      : '') +
    '</div>'
  );
}
const roundCount = (n) => num(n) + ' ' + tr(n === 1 ? 'রাউন্ড|round' : 'রাউন্ড|rounds');
const roundRange = () => num(1) + '–' + num(E.maxRounds);
const winRule =
  'নগদ ও সম্পদের মূল্য যোগ করে ঋণ বাদ দিন। যার মোট বেশি, সে জিতবে।|Highest net worth wins. Add cash and assets, then subtract debts.';
function matchLength() {
  const rounds = config.rounds;
  const editable = !online() || host();
  const fixedMode = rounds > 0 && !quickRounds.includes(rounds) && modes.find(([, n]) => n === rounds);
  return (
    '<section class="match-length">' +
    '<h3>' +
    tr('খেলার ধরন|Match format') +
    (fixedMode ? ' · ' + tr(fixedMode[0]) : '') +
    '</h3>' +
    (editable
      ? '<div class="row">' +
        btn('survival', 'মূল নিয়ম|Survival', Trophy, !rounds ? 'primary' : '') +
        btn('fast', 'দ্রুত ম্যাচ|Fast match', FastForward, rounds && !fixedMode ? 'primary' : '') +
        '</div>'
      : '') +
    '<p role="status"><b>' +
    (rounds ? roundCount(rounds) : tr('রাউন্ডের সীমা নেই|Unlimited rounds')) +
    '</b> · ' +
    tr(
      rounds
        ? 'নিট সম্পদ সবচেয়ে বেশি হলে জয়।|Highest net worth wins.'
        : 'শেষ পর্যন্ত যিনি টিকে থাকবেন, তিনিই জিতবেন।|Last player standing wins.',
    ) +
    '</p></section>'
  );
}
function fastMatch() {
  const rounds = config.rounds && config.rounds !== E.rounds ? config.rounds : 5;
  modal(
    'দ্রুত ম্যাচ|Fast match',
    '<p>' +
      tr('সবাই একবার করে পালা পেলে এক রাউন্ড শেষ হয়।|One round gives each player a turn.') +
      '</p>' +
      '<div class="row">' +
      quickRounds.map((n) => btn('preset:' + n, roundCount(n))).join('') +
      '</div>' +
      '<label for="fastRounds">' +
      tr('মোট রাউন্ড|Total rounds') +
      ' (' +
      roundRange() +
      ')</label>' +
      input('fastRounds', num(rounds), '', 'inputmode="numeric" required aria-describedby="roundError"') +
      '<div id="roundError" role="alert"></div>' +
      '<p>' +
      tr(winRule) +
      '</p>' +
      btn('applyFast', 'রাউন্ড ঠিক করুন|Set rounds', Check, 'primary wide'),
    'fast-match',
  );
  highlightPreset();
}
function readRounds() {
  const raw = $('#fastRounds')
    .value.trim()
    .replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d));
  return /^\d+$/.test(raw) ? Number(raw) : NaN;
}
function highlightPreset() {
  const rounds = readRounds();
  popup.querySelectorAll('[data-do^="preset:"]').forEach((button) => {
    const selected = button.dataset.do === 'preset:' + rounds;
    button.classList.toggle('yellow', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  $('#roundError').textContent = '';
  $('#fastRounds').removeAttribute('aria-invalid');
}
function applyConfig(cfg) {
  if (screen !== 'lobby' || (online() && !host())) return;
  if (online()) post({ type: 'settings', config: cfg });
  else {
    config = cfg;
    render();
  }
  popup.close();
}
function configFields() {
  const cfg = online() ? room.config : config;
  const modeVal = modes.some((a) => a[1] === cfg.rounds) ? cfg.rounds : -1;
  return (
    '<div class="form">' +
    field(
      'খেলার ধরন|Match',
      select(
        'roundMode',
        modes.map(([label, n]) => [n, tr(label) + (n > 0 ? ' · ' + num(n) : '')]),
        modeVal,
      ),
    ) +
    [
      ['money', 'শুরুতে ৳|Cash ৳', 500, 50000],
      ['salary', 'বেতন ৳|Salary ৳', 0, 5000],
      ['rounds', 'রাউন্ড (০ = মূল নিয়ম)|Rounds (0 = survival)', 0, E.maxRounds],
      ['timer', 'সময় (সেকেন্ড)|Seconds', 10, 180],
    ]
      .map(([key, label, min, max]) =>
        field(label, input(key, cfg[key], '', 'type="number" min="' + min + '" max="' + max + '"')),
      )
      .join('') +
    [
      ['auctions', 'নিলাম|Auctions'],
      ['trading', 'লেনদেন|Trading'],
      ['events', 'কার্ড|Event cards'],
    ]
      .map(([key, label]) =>
        field(label, '<input type="checkbox" id="' + key + '" ' + (cfg[key] ? 'checked' : '') + '>'),
      )
      .join('') +
    '</div>'
  );
}
function readConfig() {
  const cfg = {};
  for (const key of ['auctions', 'trading', 'events']) cfg[key] = $('#' + key).checked;
  for (const key of ['money', 'salary', 'rounds', 'timer']) {
    if (!$('#' + key).reportValidity() || !$('#' + key).value) throw Error();
    cfg[key] = Number($('#' + key).value);
  }
  return settings(cfg);
}
const sharingMessages = {
  pending: 'লাইভ সাইটে রুম যুক্ত হচ্ছে…|Connecting room to the live site…',
  ready:
    'লাইভ সাইট থেকে এই কোডে যোগ দেওয়া যাবে। এই ট্যাব খোলা রাখুন।|Friends can join from the live site with this code. Keep this tab open.',
  offline:
    'লাইভ সাইটে সংযোগ নেই। এখন শুধু এই সার্ভার থেকে যোগ দেওয়া যাবে।|Live site unavailable. Only players on this server can join right now.',
};
function setShareStatus(status) {
  shareStatus = status;
  const label = $('#shareStatus');
  if (label) {
    label.dataset.status = status;
    label.textContent = tr(sharingMessages[status]);
  }
}
function lobby() {
  const p = online() ? me() : players[editing],
    list = online() ? room.people.filter((a) => !a.watch) : players;
  const available = (key, n) => list.some((a) => a !== p && a[key] === n);
  const picker = (key, n, label, img) =>
    '<button data-do="pick:' +
    key +
    ':' +
    n +
    '" class="pick ' +
    (p[key] === n ? 'active' : '') +
    '" ' +
    (key !== 'avatar' && available(key, n) ? 'disabled' : '') +
    ' aria-label="' +
    tr(label) +
    '" title="' +
    tr(label) +
    '" style="--color:' +
    colors[n % 6] +
    '">' +
    (img ? art(img) : '') +
    '</button>';
  const info = online()
    ? '<div class="invite"><button type="button" data-do="copyCode" title="' +
      tr('কোড কপি করুন|Copy code') +
      '"><strong>' +
      room.code +
      '</strong>' +
      icon(Copy, 16) +
      '</button>' +
      btn('copy', 'লিংক কপি|Copy link', Copy) +
      '</div>' +
      (shareStatus
        ? '<small id="shareStatus" role="status" data-status="' +
          shareStatus +
          '">' +
          tr(sharingMessages[shareStatus]) +
          '</small>'
        : '')
    : '';
  const head = online()
    ? room.name || 'অনলাইন রুম|Online room'
    : mode === 'solo'
      ? 'কম্পিউটারের সাথে খেলুন|Play vs computer'
      : 'একসাথে খেলুন|Local multiplayer';
  const profile = observer()
    ? '<h3>' + tr('দর্শক|Spectator') + '</h3>'
    : '<div class="row">' +
      input('nickname', p.name, 'আপনার নাম|Nickname', 'maxlength="20" aria-label="Nickname"') +
      (p.bot || (!online() && mode === 'local' && editing > 0)
        ? select(
            'bot',
            [
              ...(mode === 'local' ? [[0, 'মানুষ|Human']] : []),
              [1, 'সহজ|Easy'],
              [2, 'মাঝারি|Medium'],
              [3, 'কঠিন|Hard'],
            ],
            p.bot,
          )
        : '') +
      '</div><h3>' +
      tr('অবতার ও রং|Avatar and colour') +
      '</h3><div class="picks avatars">' +
      avatars.map((img, i) => picker('avatar', i, tr('অবতার |Avatar ') + num(i + 1), img)).join('') +
      '</div><div class="picks colors">' +
      colors.map((c, i) => picker('color', i, tr('রং |Colour ') + num(i + 1))).join('') +
      '</div><h3>' +
      tr('আপনার গুটি|Your token') +
      ' · ' +
      tr(tokens[p.token]) +
      '</h3><div class="picks">' +
      tokens.map((name, i) => picker('token', i, name, 'p' + i)).join('') +
      '</div>';
  app.innerHTML =
    '<section class="scenery lobby"><div class="paper"><header>' +
    circle('leave', ChevronLeft, 'ফিরুন|Back') +
    '<h2>' +
    esc(tr(head)) +
    '</h2>' +
    circle('settings', Settings, 'সেটিংস|Settings') +
    '</header><div class="columns"><div>' +
    info +
    '<h3>' +
    tr('খেলোয়াড়|Players') +
    ' · ' +
    num(list.length) +
    '/' +
    num(peerMatch() ? 2 : 6) +
    '</h3>' +
    list.map(person).join('') +
    (online() && host() && !peerMatch() && list.length < 6
      ? '<div class="row">' +
        select(
          'botLevel',
          [
            [1, 'সহজ|Easy'],
            [2, 'মাঝারি|Medium'],
            [3, 'কঠিন|Hard'],
          ],
          2,
        ) +
        btn('addBot', 'বট যোগ করুন|Add bot', Plus) +
        '</div>'
      : '') +
    (!online()
      ? '<div class="row">' +
        btn(
          'add',
          mode === 'solo' ? 'বট যোগ করুন|Add bot' : 'যোগ করুন|Add player',
          Plus,
          '',
          list.length >= 6,
        ) +
        circle('remove', Minus, 'কমান|Remove', list.length <= 2) +
        '</div>'
      : peerMatch()
        ? '<small>' +
          tr(
            host()
              ? 'বন্ধুকে আমন্ত্রণের লিংক পাঠান। খেলা শেষ হওয়া পর্যন্ত এই ট্যাব খোলা রাখুন।|Send your friend the invite link. Keep this tab open until the game ends.'
              : 'দুজন প্রস্তুত হলে হোস্ট খেলা শুরু করবেন।|Once both players are ready, the host can start.',
          ) +
          '</small>'
        : '<small>' + tr('দর্শক|Spectators') + ' ' + num(room.people.length - list.length) + '</small>') +
    matchLength() +
    '</div><div>' +
    profile +
    '</div></div><footer>' +
    btn('config', tr('সেটিংস|Settings') + ' · ' + tk(config.money), Settings) +
    (online() && !observer()
      ? btn('ready', p.ready ? 'প্রস্তুত ✓|Ready ✓' : 'প্রস্তুত হোন|Ready', Check, p.ready ? 'primary' : '')
      : '') +
    (!online() || host()
      ? btn(
          'start',
          'খেলা শুরু|Start game',
          Play,
          'yellow',
          online() && (list.length < 2 || !list.every((a) => a.ready && a.online)),
        )
      : '') +
    '</footer></div></section>';
}
function parseRoomCode(value) {
  let raw = value.trim();
  if (raw.includes('?')) {
    try {
      raw = new URL(raw, location.href).searchParams.get('room') || '';
    } catch {
      return '';
    }
  }
  const code = raw
    .normalize('NFKC')
    .replace(/[০-৯]/g, (digit) => '০১২৩৪৫৬৭৮৯'.indexOf(digit))
    .replace(/[\s\u200b-\u200f\u2060-]/g, '')
    .toUpperCase();
  return /^[0-9A-F]{8}$/.test(code) ? code : '';
}
function joinDialog(create = false) {
  modal(
    create ? 'রুম তৈরি করুন|Create room' : 'রুমে যোগ দিন|Join a room',
    '<div class="form">' +
      (create
        ? field(
            'রুমের নাম|Room name',
            input('roomName', tr('বন্ধুদের আড্ডা|Friends table'), '', 'maxlength="32"'),
          )
        : '') +
      field('ডাকনাম|Nickname', input('nick', load('name', ''), 'আপনার নাম|Your name', 'maxlength="20"')) +
      (!create
        ? field(
            'রুম কোড|Room code',
            input(
              'code',
              parseRoomCode(invite),
              'ABCD1234',
              'autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go"',
            ),
          ) + (STATIC_SITE ? '' : field('দর্শক|Spectate', '<input type="checkbox" id="watch">'))
        : '') +
      '</div>' +
      (!create
        ? '<small>' +
          tr(
            '৮ অক্ষরের কোড লিখুন অথবা আমন্ত্রণের লিংক পেস্ট করুন।|Enter the 8-character code or paste an invite link.',
          ) +
          '</small>'
        : '') +
      (STATIC_SITE
        ? ''
        : field('লাইভ সাইটের সঙ্গেও খেলুন|Play across sites', '<input id="crossPlay" type="checkbox">')) +
      '<p><small>' +
      tr(
        'ভিন্ন সাইটে খেলতে PeerJS দুই ডিভাইসকে সরাসরি যুক্ত করে। শুধু পরিচিত বন্ধুর সঙ্গে খেলুন।|Cross-site play connects devices directly using PeerJS. Play only with a trusted friend.',
      ) +
      '</small></p>' +
      '<div id="connectStatus" role="status" aria-live="polite"></div>' +
      btn(
        create ? 'connect:create' : 'connect:join',
        create ? 'রুম তৈরি করুন|Create room' : 'যোগ দিন|Join',
        LogIn,
        'primary wide',
      ),
    'connect',
  );
}

const actions = {
  downgrade: 'এক ধাপ বিক্রি|Sell level',
  demolish: 'বাড়ি বিক্রি|Sell house',
  debt: 'দেনা|Debt',
  settle: 'শোধ করুন|Settle',
  bankrupt: 'দেউলিয়া ঘোষণা|Bankruptcy',
  cancel: 'বাতিল|Cancel',
  counter: 'পাল্টা প্রস্তাব|Counter',
  upkeep: 'রক্ষণাবেক্ষণ|Upkeep',
  invest: 'বিনিয়োগ|Invest',
  roll: 'পাশা ফেলুন|Roll dice',
  end: 'পালা শেষ|End turn',
  auction: 'নিলাম|Auction',
  bid: 'দর দিন|Bid',
  pass: 'বাদ দিন|Pass',
  buy: 'কিনুন|Buy',
  mortgage: 'বন্ধক|Mortgage',
  redeem: 'ছাড়ান|Redeem',
  sell: 'বিক্রি|Sell',
  upgrade: 'ব্যবসা বাড়ান|Upgrade',
  house: 'বাড়ি বানান|Build house',
  draw: 'কার্ড নিন|Collect',
  pay: 'দিন|Pay',
  wait: 'এক পালা বাদ|Skip a turn',
  stay: 'থাকুন|Stay',
  travel: 'যাত্রা|Travel',
  offer: 'প্রস্তাব দিন|Offer',
  accept: 'রাজি|Accept',
  reject: 'না|Reject',
  trade: 'লেনদেন|Trade',
  land: 'এলেন|Landed',
  rent: 'ভাড়া দিলেন|Rent paid',
  income: 'ভাড়া পেলেন|Rent received',
  salary: 'বেতন|Salary',
  tax: 'আয়কর|Tax',
  police: 'জরিমানা|Fine',
  rest: 'বিশ্রাম|Rest',
  fair: 'মেলা|Festival',
  skip: 'পালা বাদ|Skipped',
  out: 'দেউলিয়া|Bankrupt',
  gift: 'পুরস্কার|Reward',
  expense: 'খরচ|Expense',
  jam: 'জ্যাম|Traffic',
};
function eventLine(e) {
  return (
    '<div class="entry"><i style="background:' +
    colors[g.players[e.id].color] +
    '"></i><div><b>' +
    esc(g.players[e.id].name) +
    '</b> ' +
    tr(actions[e.label]) +
    (e.tile !== null ? ' · ' + tr(board[e.tile].name) : '') +
    (e.target != null ? ' · ' + esc(g.players[e.target].name) : '') +
    '</div>' +
    (e.amount
      ? '<strong class="' + (e.amount > 0 ? 'plus' : 'minus') + '">' + tk(e.amount) + '</strong>'
      : '') +
    '</div>'
  );
}
function latestEvent(e) {
  if (!e) return '';
  if (e.label !== 'income') return eventLine(e);
  const payer = g.players[e.target],
    owner = g.players[e.id];
  return (
    '<div class="entry rent-transfer"><div>' +
    tr('ভাড়া|Rent') +
    ' · ' +
    tr(board[e.tile].name) +
    '<br><bdi>' +
    esc(payer.name) +
    '</bdi> → <bdi>' +
    esc(owner.name) +
    '</bdi></div><strong>' +
    tk(e.amount) +
    '</strong></div>'
  );
}
function coords(id) {
  return id <= 10 ? [11 - id, 11] : id <= 20 ? [1, 21 - id] : id <= 30 ? [id - 19, 1] : [11, id - 29];
}
function tile(t) {
  const [x, y] = coords(t.id),
    a = g.lots[t.id],
    owner = g.players[a?.owner],
    corner = t.id % 10 === 0;
  const pieces = g.players.filter((p) => !p.out && p.pos === t.id);
  return (
    '<button data-do="tile:' +
    t.id +
    '" class="tile ' +
    t.kind +
    (corner ? ' corner' : '') +
    (pieces.some((p) => p.id === g.turn) ? ' here' : '') +
    (owner ? ' owned' : '') +
    '" style="grid-area:' +
    y +
    '/' +
    x +
    ';--band:' +
    (bands[t.group] || 'transparent') +
    ';--owner:' +
    (owner ? colors[owner.color] : 'transparent') +
    '" title="' +
    tr(t.name) +
    (owner ? ' · ' + tr('মালিক|Owner') + ' — ' + esc(owner.name) : '') +
    '">' +
    (owner ? '<span class="seal">' + num(owner.id + 1) + '</span>' : '') +
    art(t.art, 'thumb') +
    '<span>' +
    tr(t.name) +
    '</span>' +
    (a ? '<small>' + (a.loan ? tr('বন্ধক|Loan') : tk(t.price)) + '</small>' : '') +
    (a?.house || a?.level
      ? '<b class="flag">' + (a.house ? '⌂' : '') + (a.level ? num(a.level) : '') + '</b>'
      : '') +
    (a?.level ? art('s' + (a.level - 1), 'built') : a?.house ? art('s5', 'built') : '') +
    '<div class="pieces count' +
    pieces.length +
    '">' +
    pieces
      .map(
        (p) =>
          '<div class="piece token-' +
          p.token +
          '" id="piece' +
          p.id +
          '" style="--color:' +
          colors[p.color] +
          '">' +
          art('p' + p.token, '', false, tokens[p.token]) +
          '</div>',
      )
      .join('') +
    '</div></button>'
  );
}
const dieFaces = [
  ['Y', 0, [5]],
  ['Y', 90, [1, 9]],
  ['X', 90, [1, 5, 9]],
  ['X', -90, [1, 3, 7, 9]],
  ['Y', -90, [1, 3, 5, 7, 9]],
  ['Y', 180, [1, 3, 4, 6, 7, 9]],
];
const cubeFaces = dieFaces
  .map(([axis, angle, pips]) => {
    const dots = pips
      .map((k) => `<i style="grid-area:${Math.ceil(k / 3)}/${((k - 1) % 3) + 1}"></i>`)
      .join('');
    return `<span style="transform:rotate${axis}(${angle}deg) translateZ(.499em)">${dots}</span>`;
  })
  .join('');
function die(n) {
  // Undo the selected face's rotation so its pips face the player.
  const [axis, angle] = dieFaces[n - 1];
  return `<span class="die" aria-hidden="true"><span class="cube" style="--result:rotate${axis}(${-angle}deg)">${cubeFaces}</span></span>`;
}
function diceResult() {
  const [first, second] = g.dice;
  const compact = g.phase === 'card' && !animating && mine();
  return (
    '<output class="dice' +
    (animating ? ' rolling' : compact ? ' compact' : '') +
    '" aria-label="' +
    tr('শেষ চালের পাশা|Last roll') +
    '">' +
    die(first) +
    die(second) +
    (g.rolls
      ? `<span class="score">${num(first)} + ${num(second)} = <strong>${num(first + second)}</strong></span>`
      : '') +
    '</output>'
  );
}
function decision() {
  const p = g.players[actor(g)],
    t = board[p.pos],
    a = g.auction,
    deal = g.trade;
  const doBtn = (op, i, label = actions[op], css = 'yellow', disabled = false) =>
    btn('act:' + op, label, i, css, disabled);
  if (paused) return btn('pause', 'চালিয়ে যান|Resume', Play, 'yellow');
  if (g.phase === 'over') return btn('results', 'ফলাফল|Results', Trophy, 'yellow');
  if (animating) return '';
  if (!mine())
    return (
      '<div class="waiting">' +
      esc(p.name) +
      ' · ' +
      tr(g.trade ? actions.trade : actions[g.phase] || 'চাল দিচ্ছেন|Playing') +
      '…</div>'
    );
  if (deal) return btn('deal', 'প্রস্তাব দেখুন|Review trade', ArrowRightLeft, 'yellow');
  if (a)
    return (
      '<strong>' +
      tr(board[a.tile].name) +
      ' · ' +
      tk(a.bid) +
      (a.high !== null ? ' · ' + esc(g.players[a.high].name) : '') +
      '</strong><div>' +
      doBtn('bid', Gavel, tr(actions.bid) + ' ' + tk(bidMin(g)), 'yellow', p.cash < bidMin(g)) +
      doBtn('pass', X, actions.pass, 'cream') +
      '</div>'
    );
  switch (g.phase) {
    case 'debt':
      return (
        '<strong>' +
        tr('দেনা|Due') +
        ' ' +
        tk(g.debt.amount) +
        ' · ' +
        tr('নগদ|Cash') +
        ' ' +
        tk(p.cash) +
        '</strong>' +
        btn('debt', 'দেনা মেটান|Resolve debt', HandCoins, 'yellow')
      );
    case 'roll':
      return doBtn('roll', Dices);
    case 'end':
      return doBtn('end', Check);
    case 'buy':
      return (
        '<button class="landed" data-do="tile:' +
        t.id +
        '">' +
        art(t.art) +
        '<strong>' +
        tr(t.name) +
        ' · ' +
        tr('ভাড়া|Rent') +
        ' ' +
        tk(t.base) +
        '<br>' +
        tr(p.cash >= t.price ? 'অবশিষ্ট|After purchase' : 'ঘাটতি|Short by') +
        ' ' +
        tk(Math.abs(p.cash - t.price)) +
        '</strong></button><div>' +
        doBtn('buy', Store, tr(actions.buy) + ' ' + tk(t.price), 'yellow', p.cash < t.price) +
        doBtn('auction', Gavel, g.config.auctions ? actions.auction : actions.pass, 'cream') +
        '</div>'
      );
    case 'card': {
      const [sum, title, dish, choice] = decks[g.card.deck][g.card.index];
      return (
        '<div class="card">' +
        art(dish != null ? foodArt(dish) : t.art) +
        '<strong>' +
        tr(title) +
        '</strong>' +
        (sum ? '<b>' + tk(sum) + '</b>' : '') +
        '</div>' +
        '<div>' +
        doBtn('draw', Check) +
        (['risk', 'promotion'].includes(choice) ? btn('betInfo', actions.invest, Coins, 'cream') : '') +
        '</div>'
      );
    }
    case 'travel':
      return (
        '<div>' +
        btn(
          'stations',
          tr(actions.travel) + ' ' + tk(p.tickets ? 0 : t.fare),
          MapPin,
          'yellow',
          !p.tickets && p.cash < t.fare,
        ) +
        doBtn('stay', X, actions.stay, 'cream') +
        '</div>'
      );
    case 'jam':
      return (
        '<div>' +
        doBtn('pay', Coins, tk(E.traffic), 'yellow', p.cash < E.traffic) +
        doBtn('wait', Clock, actions.wait, 'cream') +
        '</div>'
      );
  }
}
function playerRow(p) {
  const list = owned(g, p.id);
  return (
    '<button data-do="portfolio:' +
    p.id +
    '" class="player ' +
    (actor(g) === p.id ? 'active' : '') +
    (p.out ? ' out' : '') +
    '" style="--color:' +
    colors[p.color] +
    '">' +
    '<span class="rank">' +
    num(rank(g).findIndex((q) => q.id === p.id) + 1) +
    '</span>' +
    avatar(p) +
    '<div><strong>' +
    art('p' + p.token, 'inline-token') +
    num(p.id + 1) +
    ' · ' +
    esc(p.name) +
    (mode !== 'local' && p.id === localId() ? ' • ' + tr('আমি|me') : '') +
    (p.bot ? ' ' + icon(Bot, 15) : '') +
    (p.boost >= g.round ? ' +25%' : '') +
    (online() && !room.people.some((a) => a.uid === p.uid && a.online) ? ' ○' : '') +
    '</strong><small>' +
    icon(Landmark, 13) +
    tk(worth(g, p.id)) +
    ' · ' +
    icon(MapPin, 13) +
    num(list.length) +
    ' · ' +
    icon(House, 13) +
    num(list.filter((t) => g.lots[t.id].house).length) +
    ' · ' +
    icon(Store, 13) +
    num(list.filter((t) => g.lots[t.id].level).length) +
    '</small></div><b>' +
    (p.out ? tr('দেউলিয়া|Out') : tk(p.cash)) +
    '</b></button>'
  );
}
const compact = matchMedia('(max-width: 700px) and (max-aspect-ratio: 3/4)');
function positionActions() {
  const center = $('.center .decision'),
    dock = $('.action-dock');
  if (!center || !dock) return;
  if (!compact.matches) {
    center.append(...dock.childNodes);
    return;
  }
  const controls = center.lastElementChild;
  if (controls?.matches('button') || controls?.querySelector('button')) dock.append(controls);
}
compact.addEventListener('change', positionActions);
function match() {
  const who = g.players[actor(g)],
    id = localId(),
    assets = owned(g, id),
    latest = latestEvent(g.log[0]);
  const progress =
    (config.rounds === g.round ? tr('শেষ রাউন্ড|Final round') : tr('রাউন্ড|Round')) +
    ' ' +
    num(g.round) +
    (config.rounds ? ' / ' + num(config.rounds) : '');
  app.innerHTML =
    '<div class="table ' +
    (panel ? 'show-' + panel : '') +
    '"><aside class="left"><header>' +
    logo() +
    '<div>' +
    (online()
      ? '<b>' +
        esc(room.name) +
        '</b>' +
        btn('copyCode', room.code, Copy) +
        btn('copy', 'আমন্ত্রণ|Invite', Users)
      : '<b>' + tr(mode === 'solo' ? 'একক খেলা|Solo' : 'স্থানীয় খেলা|Local') + '</b>') +
    '<small>' +
    progress +
    '</small></div>' +
    circle('panel', X, 'বন্ধ|Close') +
    '</header><div class="tabs">' +
    btn('tab:log', 'ঘটনা|Events', History, tab === 'log' ? 'active' : '') +
    btn('tab:cash', 'হিসাব|Ledger', Coins, tab === 'cash' ? 'active' : '') +
    (online() ? btn('tab:chat', 'চ্যাট|Chat', MessageCircle, tab === 'chat' ? 'active' : '') : '') +
    '</div><div id="feed"></div>' +
    (online()
      ? '<div id="typing"></div><div class="compose">' +
        circle('react', Smile, 'প্রতিক্রিয়া|React') +
        input('message', chatDraft, 'বার্তা লিখুন|Message', 'maxlength="240"') +
        circle('send', Send, 'পাঠান|Send') +
        '</div>'
      : '<div class="strategy">' +
        tr('চক্করে নিট বেতন|Net salary per lap') +
        ' <b>' +
        tk(config.salary - maintenance(g, id)) +
        '</b><br>' +
        tr(
          g.players.length > 2
            ? 'প্রতি রাউন্ডে পালার ক্রম উল্টাবে।|Turn order reverses each round.'
            : 'পালা করে খেলুন।|Turns alternate.',
        ) +
        '</div>') +
    '</aside>' +
    '<div class="phonehead"><div>' +
    logo() +
    '<b>' +
    progress +
    '</b></div><div class="phoneplayers">' +
    g.players
      .map(
        (p) =>
          '<button data-do="portfolio:' +
          p.id +
          '" class="' +
          (actor(g) === p.id ? 'active' : '') +
          '" style="--color:' +
          colors[p.color] +
          '">' +
          art('p' + p.token) +
          '<span>' +
          esc(p.name) +
          '</span><b>' +
          tk(p.cash) +
          '</b></button>',
      )
      .join('') +
    '</div></div><section class="board"><div class="river"><div class="landscape"></div><div class="water"></div>' +
    art('p2', 'sailing') +
    '<div class="season"></div><div class="turn" style="--color:' +
    colors[who.color] +
    '">' +
    art('p' + who.token) +
    '<strong>' +
    esc(who.name) +
    ' · ' +
    tr(g.rolls ? 'পালা|Turn' : 'প্রথম চাল|Starts') +
    '</strong><span>' +
    icon(Clock, 16) +
    '<b id="clock"></b></span></div>' +
    '<div class="decks">' +
    [3, 8]
      .map((i) => '<button data-do="tile:' + i + '">' + art(board[i].art) + tr(board[i].name) + '</button>')
      .join('') +
    '</div>' +
    '<div class="center">' +
    diceResult() +
    '<div class="decision" aria-live="polite">' +
    decision() +
    '</div></div>' +
    '<div class="subtitle" role="status">' +
    (latest || tr('ঘুরে বেড়াও বাংলাদেশ, গড়ে তোলো তোমার সাম্রাজ্য!|Travel Bangladesh and build your empire!')) +
    '</div></div>' +
    board.map(tile).join('') +
    '</section>' +
    '<aside class="right"><header><h3>' +
    tr('খেলোয়াড়|Players') +
    '</h3>' +
    circle('help', BookOpen, 'খেলার নিয়ম|Rules') +
    circle('mute', opts.master ? Volume2 : VolumeX, 'শব্দ|Sound') +
    circle('settings', Settings, 'সেটিংস|Settings') +
    circle('leave', LogOut, 'বের হন|Leave') +
    circle('panel', X, 'বন্ধ|Close') +
    '</header><div class="roster">' +
    g.players.map(playerRow).join('') +
    '</div>' +
    '<h3>' +
    tr(observer() ? 'দর্শক|Spectator' : 'আমার বিনিয়োগ|My investments') +
    '</h3><div class="assets">' +
    (assets
      .map(
        (t) =>
          '<button data-do="tile:' +
          t.id +
          '" style="--band:' +
          bands[t.group] +
          '" title="' +
          tr(t.name) +
          '">' +
          art(t.art) +
          '</button>',
      )
      .join('') || '<small>' + tr('এখনো কোনো বিনিয়োগ নেই|No investments yet') + '</small>') +
    '</div><div class="stack">' +
    (me()?.voice
      ? btn('mic', micMuted() ? 'মাইক চালু|Unmute mic' : 'মাইক বন্ধ|Mute mic', micMuted() ? MicOff : Mic)
      : '') +
    (online() && !observer()
      ? btn('voice', me().voice ? 'কথা বন্ধ|Leave voice' : 'কথা বলুন|Join voice', me().voice ? MicOff : Mic)
      : '') +
    (g.trade
      ? btn('deal', 'চলমান লেনদেন|Current offer', ArrowRightLeft, 'yellow')
      : g.config.trading && free() && !g.offered && !animating
        ? btn('trade', actions.trade, ArrowRightLeft, 'primary')
        : '') +
    (online()
      ? ''
      : btn('pause', paused ? 'চালিয়ে যান|Resume' : 'বিরতি|Pause', paused ? Play : Pause, '', animating)) +
    '</div></aside>' +
    '<div class="phoneevent">' +
    (latest || tr('খেলা শুরু!|Game started!')) +
    '</div><div class="decision action-dock"></div><nav class="mobilebar">' +
    btn('panel:left', online() ? 'চ্যাট|Chat' : 'ঘটনা|Events', online() ? MessageCircle : History) +
    circle('magnify', ZoomIn, 'বড় করে দেখুন|Zoom board') +
    btn('panel:right', 'খেলোয়াড়|Players', Users) +
    circle('settings', Settings, 'সেটিংস|Settings') +
    circle('leave', LogOut, 'বের হন|Leave') +
    '</nav></div>';
  positionActions();
  feed();
  tick();
}
function feed() {
  if (!$('#feed')) return;
  $('#feed').innerHTML =
    tab !== 'chat'
      ? g.log
          .filter((e) => tab === 'log' || e.amount)
          .map(eventLine)
          .join('') || '<p>' + tr('খেলা শুরু!|Game started!') + '</p>'
      : chat
          .filter((m) => !muted.has(m.from))
          .slice()
          .reverse()
          .map(
            (m) =>
              '<div class="entry"><div><b>' +
              esc(m.name) +
              '</b> ' +
              (m.event === 'chat'
                ? esc(m.message)
                : tr(m.event === 'joined' ? 'যোগ দিয়েছেন|joined' : 'বেরিয়েছেন|left')) +
              '</div>' +
              (online() && m.from !== uid && m.event === 'chat'
                ? circle('report:' + m.id, Flag, 'মিউট / রিপোর্ট|Mute / Report')
                : '') +
              '</div>',
          )
          .join('');
}
function debtDialog() {
  const p = g.players[g.turn],
    d = g.debt;
  if (!d || !mine()) return;
  modal(
    actions.debt,
    '<p>' +
      tr(actions[d.label]) +
      ' → ' +
      (d.recipient === null ? tr('ব্যাংক|Bank') : esc(g.players[d.recipient].name)) +
      ' · ' +
      tk(d.amount) +
      '</p><h3>' +
      tr('নগদ|Cash') +
      ' ' +
      tk(p.cash) +
      ' · ' +
      tr('ঘাটতি|Shortfall') +
      ' ' +
      tk(Math.max(0, d.amount - p.cash)) +
      '</h3>' +
      owned(g, p.id)
        .map((t) => btn('tile:' + t.id, tr(t.name) + ' · ' + tk(value(g, t)), Store, 'wide'))
        .join('') +
      '<p>' +
      tr(
        'সম্পদ বেছে বিক্রি বা বন্ধক দিন। সময় শেষ হলে স্বয়ংক্রিয় নিষ্পত্তি হবে।|Select an asset to sell or mortgage. Timeout triggers automatic settlement.',
      ) +
      '</p>' +
      (g.config.trading && !g.offered ? btn('trade', actions.trade, ArrowRightLeft) : '') +
      (canBankrupt(g)
        ? btn('confirm:bankrupt', actions.bankrupt, X, 'wide')
        : btn('act:settle', actions.settle, Check, 'primary wide', p.cash < d.amount)),
  );
}
function business(t, level) {
  if (!level) return levels[0];
  if (t.group === 0)
    return [
      '',
      'বাকরখানির দোকান|Bakarkhani stall',
      'তেহারির দোকান|Tehari shop',
      'বিরিয়ানি ঘর|Biryani restaurant',
      'কাচ্চি ঘর|Kacchi house',
      'ঐতিহ্যবাহী হোটেল|Heritage hotel',
    ][level];
  if (t.art === 'l9')
    return [
      '',
      'পাহাড়ি চা|Hill tea stand',
      'পাহাড়ি ক্যাফে|Hill café',
      'পাহাড়ি রেস্তোরাঁ|Hill restaurant',
      'কটেজ|Cottages',
      'পাহাড়ি রিসোর্ট|Mountain resort',
    ][level];
  if (['l7', 'l16', 'l20', 'l22'].includes(t.art))
    return [
      '',
      'তথ্যকেন্দ্র|Information desk',
      'স্থানীয় গাইড|Local guides',
      'ভ্রমণ সেবা|Tour service',
      'প্রদর্শনী|Exhibition',
      'দর্শনার্থী কেন্দ্র|Visitor centre',
    ][level];
  if (t.art === 'l8')
    return [
      '',
      'চা দোকান|Tea stall',
      'চা ঘর|Tea house',
      'চা বাগান ভ্রমণ|Tea tours',
      'চা ক্যাফে|Tea café',
      'চা রিসোর্ট|Tea resort',
    ][level];
  if (t.group === 4)
    return [
      '',
      'ডাবের দোকান|Coconut stand',
      'সৈকত ক্যাফে|Beach café',
      'মাছের রেস্তোরাঁ|Seafood kitchen',
      'সাগর ভিউ রেস্তোরাঁ|Seafront dining',
      'সৈকত রিসোর্ট|Beach resort',
    ][level];
  return levels[level];
}
function tileInfo(id) {
  const t = board[id],
    a = g.lots[id],
    p = g.players[a?.owner];
  const details = {
    start: 'প্রতি চক্করে বেতন|Salary per lap',
    rest: 'বিশ্রামের বোনাস|Rest bonus',
    jam: 'জ্যাম কাটান অথবা এক পালা বাদ|Pay or lose a turn',
    police: 'ট্রাফিক জরিমানা|Traffic fine',
    tax: 'আয়কর দিন|Pay tax',
    travel: 'অন্য স্টেশনে যান, বেতন ছাড়া|Travel to another station without salary',
    fair: 'মেলার বোনাস ও দোকানপ্রতি|Festival bonus plus per shop',
    gift: 'উৎসব আর খাবারের চমক|Cultural surprises and street food',
    luck: 'অপ্রত্যাশিত লাভ বা খরচ|Unexpected profits and bills',
  };
  const amounts = {
    start: config.salary,
    rest: E.rest,
    jam: -E.traffic,
    police: -E.police,
    tax: -runningTax(g),
    travel: -t.fare,
    fair: E.fair,
  };
  let html = '<button class="preview" data-do="zoom">' + art(t.art, '', true) + icon(ZoomIn) + '</button>';
  if (!a)
    html +=
      '<h3>' +
      tr(details[t.kind]) +
      ' ' +
      (amounts[t.kind] != null ? tk(amounts[t.kind]) : '') +
      (t.kind === 'fair' ? ' + ' + tk(E.fairBonus) : '') +
      '</h3>';
  else {
    html +=
      '<div class="tag" style="--band:' +
      bands[t.group] +
      '">' +
      tr(groups[t.group]) +
      ' · ' +
      tr(t.district) +
      '</div><p>' +
      tr(t.description) +
      ' ' +
      tr(t.fact) +
      ' <a target="_blank" rel="noopener noreferrer" href="' +
      t.source +
      '">' +
      tr('সূত্র|Source') +
      '</a></p><div class="facts">' +
      [
        [tr('বিনিয়োগ|Price'), tk(t.price)],
        [tr('ভাড়া|Rent'), tk(rent(g, t))],
        [tr('বন্ধক|Mortgage'), tk(t.mortgage)],
      ]
        .map(([k, v]) => '<div>' + k + '<strong>' + v + '</strong></div>')
        .join('') +
      '</div><div class="row details">' +
      art(foodArt(t.dish)) +
      '<div>' +
      tr(food[t.dish]) +
      '<br><b>' +
      esc(p?.name || tr('খালি|Open')) +
      ' · ' +
      tr(business(t, a.level)) +
      (a.house ? ' + ⌂' : '') +
      (a.loan ? ' · ' + tr(actions.mortgage) : '') +
      '</b></div>' +
      art(a.level ? 's' + (a.level - 1) : 's5') +
      '</div>';
    if (free() && p?.id === localId())
      html +=
        '<div class="row wrap">' +
        (a.loan
          ? ['redeem', 'sell']
          : [
              'house',
              'upgrade',
              'mortgage',
              ...(a.level ? ['downgrade'] : []),
              ...(a.house ? ['demolish'] : []),
              'sell',
            ]
        )
          .filter((op) => !g.debt || ['sell', 'mortgage', 'downgrade', 'demolish'].includes(op))
          .filter((op) => op !== 'house' || !a.house)
          .filter((op) => op !== 'upgrade' || a.level < 5)
          .map((op) => {
            const price = cost(g, t, op);
            return btn(
              (['mortgage', 'sell', 'downgrade', 'demolish'].includes(op) ? 'confirm:' : 'act:') +
                op +
                ':' +
                id,
              tr(actions[op]) +
                ' ' +
                tk(Math.abs(price)) +
                (op === 'upgrade'
                  ? ' → ' +
                    tr(business(t, a.level + 1)) +
                    ' · ' +
                    tr('ভাড়া|Rent') +
                    ' ' +
                    tk(rent({ ...g, lots: { ...g.lots, [id]: { ...a, level: a.level + 1 } } }, t))
                  : ''),
              op === 'upgrade' ? Store : null,
              'primary',
              price > p.cash,
            );
          })
          .join('') +
        '</div>';
    if (mine() && g.phase === 'buy' && id === g.players[g.turn].pos && !g.auction && !g.trade)
      html += btn(
        'act:buy',
        tr(actions.buy) + ' ' + tk(t.price),
        Store,
        'yellow wide',
        g.players[g.turn].cash < t.price,
      );
    html +=
      '<p>' +
      tr(
        'তিনটি সক্রিয় বিনিয়োগে দ্বিগুণ ভাড়া। প্রতি চক্করে ধাপপ্রতি খরচ |Three active sites double rent. Upkeep per level each lap ',
      ) +
      tk(E.upkeep) +
      '</p>' +
      '<details><summary>' +
      tr('ব্যবসা ও ভাড়ার তালিকা|Upgrade costs and base rents') +
      '</summary>' +
      levels
        .map(
          (s, i) =>
            '<div class="between">' +
            tr(business(t, i)) +
            '<b>' +
            tk(t.costs[i - 1] || 0) +
            ' → ' +
            tk(t.rents[i]) +
            '</b></div>',
        )
        .join('') +
      '</details><small>' +
      tr('শুধু আশেপাশের পর্যটন সেবায় কাল্পনিক বিনিয়োগ।|Fictional investment in nearby tourism services only.') +
      '</small>';
  }
  if (a && !opts.lite) html = btn('model:' + id, '৩ডি মডেল|3D model', RotateCcw, 'wide') + html;
  modal(t.name, html, 'property');
}

function portfolio(id) {
  const p = g.players[id],
    list = owned(g, id);
  modal(
    p.name,
    '<h3>' +
      (p.tickets ? tr('ফ্রি টিকিট|Free tickets') + ' ' + num(p.tickets) + ' · ' : '') +
      tr('মোট সম্পদ|Net worth') +
      ' ' +
      tk(worth(g, id)) +
      '</h3>' +
      '<p>' +
      tr('বিনিয়োগ|Invested') +
      ' ' +
      tk(list.reduce((s, t) => s + value(g, t) - t.price + (g.lots[t.id].basis ?? t.price), 0)) +
      ' · ' +
      tr('রিসোর্ট|Resorts') +
      ' ' +
      num(list.filter((t) => g.lots[t.id].level === 5).length) +
      '</p>' +
      list
        .map((t) => {
          const a = g.lots[t.id],
            invested = value(g, t) - t.price + (a.basis ?? t.price);
          return (
            '<article>' +
            btn(
              'tile:' + t.id,
              tr(t.name) +
                ' · ' +
                tr(a.loan ? actions.mortgage : groups[t.group]) +
                ' ' +
                num(list.filter((q) => q.group === t.group && !g.lots[q.id].loan).length) +
                '/৩'.replace('৩', num(3)),
              Store,
              'wide',
            ) +
            tr('ক্রয়|Acquisition') +
            ' ' +
            tk(a.acquired ?? a.basis ?? t.price) +
            ' · ' +
            tr('মূল্য|Value') +
            ' ' +
            tk(value(g, t)) +
            ' · ' +
            tr('আয়|Earned') +
            ' ' +
            tk(a.earned) +
            ' · ' +
            tr('ভাড়া থেকে আয়|Rental yield') +
            ' ' +
            (invested > 0 ? num(Math.round((a.earned * 100) / invested)) + '%' : '—') +
            ' · ' +
            tr('পরবর্তী ধাপ|Next level') +
            ' ' +
            (a.level < 5 ? tk(t.costs[a.level]) : '—') +
            '</article>'
          );
        })
        .join('') +
      (online() && p.uid !== uid
        ? btn('silence:' + p.uid, muted.has(p.uid) ? 'শব্দ চালু|Unmute' : 'মিউট|Mute', VolumeX)
        : ''),
  );
}
function trading(to) {
  const from = actor(g);
  const others = g.players.filter((p) => !p.out && p.id !== from && (!g.trade || p.id === g.trade.from));
  to ??= others[0].id;
  const options = (id) => [
    [null, 'কিছুই না|None'],
    ...(g.players[id].tickets > 0 ? [['ticket', 'ফ্রি টিকিট|Free ticket']] : []),
    ...owned(g, id)
      .filter((t) => !g.lots[t.id].loan && !(g.debt?.recipient != null && g.debt.tile === t.id))
      .map((t) => [t.id, t.name]),
  ];
  modal(
    actions.trade,
    '<div class="form">' +
      field(
        'সঙ্গী|Partner',
        select(
          'partner',
          others.map((p) => [p.id, p.name]),
          to,
        ),
      ) +
      field('দেবেন|Give', select('give', options(from), g.trade?.take ?? null)) +
      field('নেবেন|Receive', select('take', options(to), g.trade?.give ?? null)) +
      field(
        'টাকা দেবেন (+) বা নেবেন (−)|Pay (+) or request (−)',
        input('moneyOffer', -(g.trade?.money || 0), '', 'type="number"'),
      ) +
      '</div>' +
      btn('offer', g.trade ? actions.counter : actions.offer, ArrowRightLeft, 'primary wide'),
  );
}
function review() {
  const x = g.trade;
  if (!x) return;
  const line = (id, tile, amount) =>
    '<p><b>' +
    esc(g.players[id].name) +
    '</b> → ' +
    (tile === 'ticket' ? tr('ফ্রি টিকিট|Free ticket') : tile ? tr(board[tile].name) : '') +
    ' ' +
    (amount > 0 ? tk(amount) : '') +
    '</p>';
  modal(
    actions.trade,
    line(x.from, x.give, x.money) +
      line(x.to, x.take, -x.money) +
      '<p>' +
      tr('পরবর্তী নগদ|Cash after trade') +
      ' · ' +
      tk(g.players[x.from].cash - x.money) +
      ' / ' +
      tk(g.players[x.to].cash + x.money) +
      '</p>' +
      (mine()
        ? '<div class="row wrap">' +
          (x.revisions < 3 ? btn('counter', actions.counter, ArrowRightLeft) : '') +
          btn('act:accept', actions.accept, Check, 'primary') +
          btn('act:reject', actions.reject, X) +
          '</div>'
        : localId() === x.from
          ? btn('act:cancel', actions.cancel, X)
          : ''),
  );
}
function wealthChart() {
  const max = Math.max(1, ...g.history.flat());
  return (
    '<h3>' +
    tr('সম্পদের পরিবর্তন|Wealth by round') +
    '</h3><svg viewBox="0 0 360 104" class="trend">' +
    g.players
      .map(
        (p) =>
          '<polyline stroke="' +
          colors[p.color] +
          '" points="' +
          g.history
            .map((r, i) =>
              [4 + (i * 352) / Math.max(1, g.history.length - 1), 100 - (r[p.id] * 96) / max].join(','),
            )
            .join(' ') +
          '"/>',
      )
      .join('') +
    '</svg>'
  );
}
function result() {
  const players = rank(g),
    winner = players[0],
    leaders = g.winners.map((i) => g.players[i].name).join(' + '),
    minutes = Math.max(1, Math.round((g.finish - g.start) / 60000));
  const medals = (p) => {
    const list = owned(g, p.id);
    return [
      g.winners.includes(p.id) && 'নগরপতি|Nogorpoti',
      p.trips >= 2 && 'পরিবহন সম্রাট|Transit tycoon',
      list.some((t) => g.lots[t.id].level === 5) && 'সফল উদ্যোক্তা|Entrepreneur',
      p.token === 0 && p.laps >= 2 && 'রিকশা সম্রাট|Rickshaw emperor',
      list.some((t) => t.group === 0 && g.lots[t.id].level >= 4) && 'কাচ্চি কিং|Kacchi king',
      list.length >= 6 && 'জমির রাজা|Land king',
      list.some((t) => g.lots[t.id].level >= 3) && 'ব্যবসায়ী বাবু|Restaurateur',
      p.received && p.received === Math.max(...players.map((q) => q.received)) && 'ভাড়ার মহারাজ|Rent master',
      list.some((t) => t.art === 'l8') && 'চা বাগানের মালিক|Tea grower',
      list.some((t) => full(g, t, p.id)) && 'পর্যটন সম্রাট|Tourism emperor',
      p.lucky >= 3 && 'ভাগ্যবান খেলোয়াড়|Lucky player',
    ]
      .filter(Boolean)
      .map(tr)
      .join(' · ');
  };
  if (lastReport !== g.start && !observer()) {
    lastReport = g.start;
    const history = load('stats', []);
    if (!history.some((h) => h.id === g.start))
      save(
        'stats',
        [
          {
            id: g.start,
            name: leaders,
            medals: players.map((p) => ({ name: p.name, awards: medals(p) })),
            worth: worth(g, winner.id),
            turns: g.rolls,
          },
          ...history,
        ].slice(0, 100),
      );
    if (!online()) save('save', null);
    sound('win');
  }
  modal(
    'বিজয়ী • ' + leaders + '|Winner • ' + leaders,
    '<div class="winner">' +
      icon(Trophy, 40) +
      g.winners.map((i) => art('p' + g.players[i].token)).join('') +
      '<strong>' +
      tk(worth(g, winner.id)) +
      '</strong></div><p>' +
      (players.filter((p) => !p.out).length === 1
        ? tr('শেষ পর্যন্ত টিকে থেকে জয়|Last player standing')
        : roundCount(g.round) + ' · ' + tr('সর্বোচ্চ নিট সম্পদ|Highest net worth')) +
      '</p><p>' +
      num(minutes) +
      ' ' +
      tr('মিনিট|minutes') +
      ' · ' +
      num(g.rolls) +
      ' ' +
      tr('চাল|turns') +
      '</p>' +
      wealthChart() +
      players
        .map((p, i) => {
          const list = owned(g, p.id),
            top = plots.slice().sort((a, b) => (p.profits?.[b.id] || 0) - (p.profits?.[a.id] || 0))[0];
          return (
            '<article><h3>' +
            '<i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' +
            colors[p.color] +
            '"></i> ' +
            num(g.winners.includes(p.id) ? 1 : i + 1) +
            '. ' +
            esc(p.name) +
            ' · ' +
            tk(worth(g, p.id)) +
            '</h3>' +
            tr('নগদ|Cash') +
            ' ' +
            tk(p.cash) +
            ' · ' +
            tr('ঋণ বাদে সম্পদ|Net assets') +
            ' ' +
            tk(worth(g, p.id) - p.cash) +
            ' · ' +
            tr('জায়গা|Sites') +
            ' ' +
            num(list.length) +
            ' · ' +
            tr('ব্যবসা|Shops') +
            ' ' +
            num(list.filter((t) => g.lots[t.id].level).length) +
            ' · ' +
            num(p.turns) +
            ' ' +
            tr('চাল|turns') +
            '<br>' +
            tr('ভাড়া পেলেন / দিলেন|Rent earned / paid') +
            ' ' +
            tk(p.received) +
            ' / ' +
            tk(p.paid) +
            '<br>' +
            tr('বড় লেনদেন|Largest deal') +
            ' ' +
            tk(p.big) +
            ' · ' +
            tr('সেরা|Best') +
            ' ' +
            (p.profits?.[top.id] ? tr(top.name) : '—') +
            (p.outRound ? ' · ' + tr('দেউলিয়া রাউন্ড|Out in round') + ' ' + num(p.outRound) : '') +
            '<div class="badges">' +
            medals(p) +
            '</div></article>'
          );
        })
        .join('') +
      '<footer>' +
      btn('stats', 'পরিসংখ্যান|Statistics', Trophy) +
      (!online() ? btn('again', 'আবার খেলুন|Play again', RotateCcw, 'yellow') : '') +
      (!online() || host() ? btn('lobby', 'লবি|Lobby', Users) : '') +
      btn('exit', 'মেনু|Menu', Home) +
      '</footer>',
    'results',
  );
}
function post(payload) {
  if (ws?.readyState === 1) ws.send(JSON.stringify(payload));
  else toast('সংযোগ নেই|Disconnected');
}
const notices = {
  storage: 'সার্ভারে সেভ করা যায়নি। আবার চেষ্টা করুন।|Server could not save. Please retry.',
  duplicate: 'নামটি ব্যবহৃত হচ্ছে|Nickname already in use',
  invalid: 'এই চালটি সম্ভব নয়|Invalid action',
  missing:
    'রুম পাওয়া যায়নি। কোড মিলিয়ে দেখুন। হোস্ট লোকাল সার্ভারে থাকলে লাইভ সাইটের সংযোগ চালু রাখতে হবে।|Room not found. Check the code. A local host must enable Play across sites.',
  failed:
    'সংযোগ হয়নি। হোস্টের রুম খোলা আছে কি না দেখে আবার চেষ্টা করুন।|Could not connect. Check that the host still has the room open and retry.',
  slow: 'একটু অপেক্ষা করুন|Slow down',
  stale: 'চাল পরিবর্তিত হয়েছে|Turn has changed',
  reported: 'রিপোর্ট জমা হয়েছে|Report saved',
  ready: 'সবাই প্রস্তুত নয়|Waiting for players',
  taken: 'অন্য গুটি বা রং নিন|Token or colour taken',
  full: 'রুমে আসন খালি নেই অথবা খেলা শুরু হয়ে গেছে।|Room full or game already started.',
  name: 'নাম লিখুন|Enter a name',
};
function connectionNotice(message) {
  const status = popup.open && $('#connectStatus');
  if (!status) return toast(message);
  status.textContent = tr(message);
  status.scrollIntoView({ block: 'nearest' });
}
async function connect(payload) {
  clearTimeout(retry);
  if (ws) {
    ws.onclose = null;
    ws.close();
  }
  const button = popup.open && popup.querySelector('[data-do^="connect:"]');
  const pending = (busy) => {
    if (!button) return;
    if (busy) $('#connectStatus').textContent = '';
    popup.querySelectorAll('input').forEach((input) => (input.disabled = busy));
    button.disabled = busy;
    button.querySelector('span').textContent = busy ? tr('সংযোগ হচ্ছে…|Connecting…') : button.title;
  };
  pending(true);
  const viaPeer = STATIC_SITE || !!payload.viaPeer;
  const socketUrl = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/room';
  try {
    if (viaPeer) {
      const { peerRoom } = await import('./peer-room.js');
      ws = peerRoom(payload);
    } else {
      ws = new WebSocket(socketUrl);
    }
  } catch {
    pending(false);
    return connectionNotice(notices.failed);
  }
  const socket = ws;
  socket.onopen = () => post(payload);
  socket.onmessage = (e) => {
    if (ws !== socket) return;
    const x = e.message ?? JSON.parse(e.data);
    if (x.error || x.notice) {
      // A local miss is not definitive. Try the public room once, for new
      // player joins only. Never send a server resume secret to another host.
      if (x.error === 'missing' && !viaPeer && payload.type === 'join' && payload.crossPlay && !payload.watch)
        return connect({ ...payload, viaPeer: true });
      connectionNotice(notices[x.error || x.notice] || notices.failed);
      if (x.error === 'missing' && payload.type === 'resume') {
        exit();
        return;
      }
      if (!session && x.error) socket.close(1000);
      return;
    }
    if (x.welcome) {
      const { code, uid: id, secret, chat: messages } = x.welcome;
      uid = id;
      const share = !viaPeer && (payload.type === 'create' ? payload.crossPlay : payload.share);
      session = { code, secret, viaPeer, share };
      chat = messages;
      rememberSession(viaPeer && payload.type === 'create' ? null : session);
      if (share && !stopSharing) {
        setShareStatus('pending');
        import('./peer-room.js')
          .then(({ shareServerRoom }) => {
            if (ws === socket) stopSharing = shareServerRoom(code, socketUrl, setShareStatus);
          })
          .catch(() => setShareStatus('offline'));
      }
      if (invite) {
        invite = '';
        history.replaceState(null, '', location.pathname);
      }
      popup.close();
      return;
    }
    if (x.entry) {
      chat.push(x.entry);
      chat = chat.slice(-80);
      feed();
      return;
    }
    if (x.typing && x.typing !== uid && !muted.has(x.typing) && $('#typing')) {
      const el = $('#typing');
      el.textContent = (room.people.find((p) => p.uid === x.typing)?.name || '') + tr(' লিখছেন…| is typing…');
      setTimeout(() => (el.textContent = ''), 1600);
      return;
    }
    if (x.ice) {
      if (!viaPeer) configureVoice(x.ice);
      return;
    }
    if (x.signal) {
      signal(x.from, x.signal).catch(() => toast('ভয়েস সংযোগ ব্যর্থ|Voice connection failed'));
      return;
    }
    if (!x.state) return;
    if (x.state.game && !x.state.matchId) {
      exit();
      toast('একই সংস্করণ ব্যবহার করুন।|Room version mismatch. Update both devices.');
      return;
    }
    const old = g,
      active = document.activeElement,
      wasTyping = active?.id === 'message',
      wasEditing = active?.id === 'nickname',
      draft = active?.value;
    room = x.state;
    config = room.config;
    mode = 'online';
    deadline = Date.now() + room.deadline - room.now;
    syncVoice(room.people, muted).catch(() => toast('ভয়েস সংযোগ ব্যর্থ|Voice connection failed'));
    if (room.game) {
      if (old && actor(old) !== actor(room.game)) panel = '';
      if (!old) tab = 'chat';
      if (
        old &&
        old.version !== room.game.version &&
        popup.open &&
        !['property', 'results'].includes(popup.className) &&
        !$('#theme')
      )
        popup.close();
      if (old && old.version !== room.game.version && popup.className === 'property') popup.close();
      screen = 'game';
      g = room.game;
      if (old?.version !== g.version) transition(old);
      else if (!animating) render();
      if (wasTyping && $('#message')) $('#message').focus();
    } else {
      if (g) popup.close();
      g = null;
      screen = 'lobby';
      render();
      if (wasEditing && $('#nickname')) {
        $('#nickname').value = draft;
        $('#nickname').focus();
      }
    }
  };
  socket.onclose = (e) => {
    if (socket !== ws) return;
    pending(false);
    leaveVoice();
    if (e.code === 4002 || e.code === 4004) {
      if (session || payload.type === 'resume') exit();
      connectionNotice(
        e.code === 4004
          ? notices.missing
          : 'দুজনই পেজ রিফ্রেশ করে নতুন রুম তৈরি করুন।|Both players should refresh the page and start a new room.',
      );
      return;
    }
    if (e.code === 4001) {
      exit();
      return;
    }
    if (session) {
      toast('আবার সংযোগ হচ্ছে…|Reconnecting…');
      retry = setTimeout(() => connect({ type: 'resume', ...session }), 1400);
    } else if (e.code !== 1000) connectionNotice(notices.failed);
  };
}
function exit() {
  clearTimeout(retry);
  clearTimeout(botTimer);
  clearTimeout(animTimer);
  leaveVoice();
  stopSharing?.();
  stopSharing = null;
  shareStatus = '';
  if (ws) {
    ws.onclose = null;
    if (ws.readyState === 1 && session) post({ type: 'leave' });
    ws.close();
  }
  rememberSession(null);
  session = ws = room = g = uid = null;
  chat = [];
  chatDraft = '';
  muted.clear();
  panel = '';
  tab = 'log';
  paused = animating = false;
  screen = 'home';
  popup.close();
  invite = '';
  history.replaceState(null, '', location.pathname);
  render();
}
function begin(resume) {
  if (!resume) {
    g = game(players, config);
    chat = [];
    tab = 'log';
  }
  screen = 'game';
  paused = false;
  panel = '';
  popup.close();
  deadline = Date.now() + config.timer * 1000;
  transition();
}
function dispatch(action) {
  if (online()) {
    post({
      type: 'action',
      action,
      version: g.version,
      actionId: room.matchId + '-' + g.version + '-' + uid,
    });
    return;
  }
  const old = { ...g, players: g.players.map((p) => ({ ...p })), log: g.log.slice(0, 1) };
  act(g, actor(g), action);
  if (old.phase !== g.phase || actor(old) !== actor(g) || action.op === 'end')
    deadline = Date.now() + config.timer * 1000;
  transition(old);
}
function transition(old) {
  clearTimeout(botTimer);
  clearTimeout(animTimer);
  if (!online() && g.phase !== 'over') save('save', { schema, g, mode, players, config });
  const rolling = old && g.rolls !== old.rolls;
  animating = !!(rolling && !short());
  if (rolling) sound('roll');
  const finish = () => {
    animating = false;
    render();
    if (old && !short())
      g.players.forEach((p, i) => {
        const diff = p.cash - old.players[i].cash;
        if (diff) {
          const el = $('.roster [data-do="portfolio:' + i + '"]');
          el.dataset.delta = (diff > 0 ? '+' : '') + tk(diff);
          el.classList.add('changed');
          if (diff < 0) el.classList.add('loss');
        }
      });
    if (old && !short()) {
      for (const e of g.log.slice(0, 2)) {
        if (
          e.tile !== null &&
          [
            'buy',
            'trade',
            'mortgage',
            'redeem',
            'upgrade',
            'house',
            'sell',
            'demolish',
            'downgrade',
          ].includes(e.label) &&
          JSON.stringify(e) !== JSON.stringify(old.log[0])
        ) {
          $('.tile[data-do="tile:' + e.tile + '"]')?.animate(
            [
              { filter: 'brightness(1.5)', transform: 'scale(.88)' },
              { transform: 'scale(1.05)' },
              { transform: 'scale(1)' },
            ],
            { duration: 420 / opts.speed },
          );
        }
        if (e.label !== 'trade') break;
      }
      if (rolling)
        $('#piece' + old.turn)?.animate(
          [{ transform: 'translateY(-14%)' }, { transform: 'scale(1.08,.93)' }, { transform: 'none' }],
          { duration: 250 / opts.speed },
        );
    }
    if (rolling)
      sound(
        g.phase === 'card' ? 'card' : g.players[old.turn].pos === 5 ? 'train' : 'land',
        g.players[old.turn].token,
      );
    if (
      g.log.length &&
      (!old || JSON.stringify(g.log[0]) !== JSON.stringify(old.log[0])) &&
      ['income', 'buy', 'upgrade', 'house', 'gift', 'rent', 'trade'].includes(g.log[0].label)
    )
      sound(g.log[0].label);
    if (old && old.turn !== g.turn && mine()) sound('turn');
    if (g.phase === 'over') {
      result();
      return;
    }
    if (!online() && !paused && g.players[actor(g)].bot)
      botTimer = setTimeout(() => dispatch(bot(g)), short() ? 160 : 850);
  };
  if (!animating) {
    finish();
    return;
  }
  render();
  const p = g.players[old.turn],
    piece = $('#piece' + old.turn),
    steps = g.dice[0] + g.dice[1];
  if (piece) {
    const rect = piece.getBoundingClientRect();
    const frames = Array.from({ length: steps + 1 }, (_, i) => {
      const at = (p.pos - steps + i + 40) % 40,
        b = $('[data-do="tile:' + at + '"]').getBoundingClientRect();
      return {
        transform:
          'translate(' +
          (b.x + b.width / 2 - rect.x - rect.width / 2) +
          'px,' +
          (b.y + b.height / 2 - rect.y - rect.height / 2) +
          'px) scale(' +
          (i === steps ? 1 : 1.24) +
          ')',
      };
    });
    piece.style.zIndex = 15;
    piece.animate(frames, {
      duration: (steps * 80) / opts.speed,
      delay: 670 / opts.speed,
      fill: 'backwards',
    });
  }
  animTimer = setTimeout(finish, (720 + steps * 80) / opts.speed);
}
function tick() {
  if (!g || g.phase === 'over') return;
  const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  if ($('#clock')) $('#clock').textContent = paused ? 'Ⅱ' : num(remaining);
  if (!online() && !paused && !animating && !remaining) {
    popup.close();
    dispatch(timeout(g));
  }
}
setInterval(tick, 300);
setInterval(async () => {
  if (!me()?.voice || !g || document.hidden) return;
  const ids = await talking().catch(() => []);
  g?.players.forEach((p) =>
    $('.player[data-do="portfolio:' + p.id + '"]')?.classList.toggle('talking', ids.includes(p.uid)),
  );
}, 450);
window.addEventListener('pagehide', leaveVoice);
function say(message) {
  if (!message?.trim()) return;
  if (online()) post({ type: 'chat', message });
  else chat.push({ event: 'chat', name: g.players[localId()].name, message: message.slice(0, 240) });
  chatDraft = '';
  tab = 'chat';
  render();
  $('#message')?.focus();
}
function changePlayer(update) {
  if (update.token != null && (online() || !editing)) save('token', update.token);
  if (online()) post({ type: 'profile', ...me(), ...update });
  else {
    Object.assign(players[editing], update);
    render();
  }
}
function preferencesChanged() {
  save('settings', opts);
  initSound(opts);
  render();
}
document.addEventListener('input', (e) => {
  const { id, value, checked } = e.target;
  if (id === 'fastRounds') highlightPreset();
  if (id === 'rounds') $('#roundMode').value = modes.some(([, n]) => n === Number(value)) ? value : '-1';
  if (id === 'code' || id === 'nick') {
    $('#connectStatus').textContent = '';
    if (id === 'code' && !e.isComposing) {
      const code = parseRoomCode(value);
      if (code && code !== value) e.target.value = code;
    }
  }
  if (id === 'message') {
    chatDraft = value;
    if (online()) post({ type: 'typing' });
  }
  if (id === 'nickname' && !online()) players[editing].name = value.replace(/[|<>]/g, '');
  if (
    [
      'master',
      'environment',
      'speed',
      'music',
      'voice',
      'effects',
      'theme',
      'language',
      'skip',
      'lite',
    ].includes(id)
  ) {
    opts[id === 'language' ? 'lang' : id] = ['skip', 'lite'].includes(id) ? checked : Number(value);
    preferencesChanged();
    if (id === 'language') preferences();
  }
});
document.addEventListener('change', (e) => {
  const { id, value } = e.target;
  if (id === 'roundMode') $('#rounds').value = Number(value) === -1 ? 15 : value;
  if (id === 'partner') trading(Number(value));
  if (id === 'bot') changePlayer({ bot: Number(value) });
  if (id === 'nickname' && online() && value.trim() !== me().name) changePlayer({ name: value.trim() });
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing && e.target.id === 'fastRounds') {
    e.preventDefault();
    popup.querySelector('[data-do="applyFast"]').click();
    return;
  }
  if (e.key === 'Enter' && !e.isComposing && ['nick', 'code'].includes(e.target.id)) {
    e.preventDefault();
    if (e.target.id === 'nick' && $('#code') && !$('#code').value) $('#code').focus();
    else popup.querySelector('[data-do^="connect:"]').click();
    return;
  }
  if (e.key === 'Enter' && e.target.id === 'message') say(chatDraft);
  if (['Enter', ' '].includes(e.key) && e.target.getAttribute('role') === 'button') {
    e.preventDefault();
    e.target.click();
  }
});
popup.addEventListener('close', () => {
  if (popup.className === 'connect' && !session && ws) {
    ws.onclose = null;
    ws.close();
    ws = null;
  }
});
popup.addEventListener('click', (e) => {
  if (e.target === popup) {
    const b = popup.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) popup.close();
  }
});
document.addEventListener('click', async (e) => {
  const button = e.target.closest('[data-do]');
  if (!button || button.disabled) return;
  const [op, key, v] = button.dataset.do.split(':'),
    n = Number(key);
  initSound(opts);
  if (op !== 'act') sound('click');
  try {
    switch (op) {
      case 'language':
        opts.lang = 1 - opts.lang;
        preferencesChanged();
        break;
      case 'mute':
        if (opts.master) {
          opts.lastVolume = opts.master;
          opts.master = 0;
        } else opts.master = opts.lastVolume || 85;
        preferencesChanged();
        break;
      case 'settings':
        preferences();
        break;
      case 'practice':
        lesson(0);
        break;
      case 'answer':
        if (Number(v) === n % 2) lesson(n + 1);
        else toast('আবার চেষ্টা করুন|Try again');
        break;
      case 'help':
        help();
        break;
      case 'close':
        popup.close();
        break;
      case 'profile':
        modal(
          'পরিচয়|Profile',
          input('profileName', load('name', ''), 'নাম|Name', 'maxlength="20"') +
            select(
              'profileToken',
              tokens.map((t, i) => [i, t]),
              load('token', 0),
            ) +
            btn('saveProfile', 'সংরক্ষণ|Save', Check, 'primary wide'),
        );
        break;
      case 'saveProfile': {
        const name = $('#profileName').value.trim().replace(/[<>|]/g, '');
        if (!name) return toast(notices.name);
        save('name', name);
        save('token', Number($('#profileToken').value));
        popup.close();
        break;
      }
      case 'stats':
        modal(
          'পরিসংখ্যান|Statistics',
          load('stats', [])
            .map(
              (h) =>
                '<article>' +
                new Date(h.id).toLocaleDateString() +
                ' · ' +
                esc(h.name) +
                ' · ' +
                tk(h.worth) +
                ' · ' +
                num(h.turns) +
                ' ' +
                tr('চাল|turns') +
                (h.medals || [])
                  .map((p) => (p.awards ? '<br>' + esc(p.name) + ' · ' + esc(p.awards) : ''))
                  .join('') +
                '</article>',
            )
            .join('') || tr('এখনো খেলা শেষ হয়নি|No completed games yet'),
        );
        break;
      case 'solo':
      case 'local':
        setup(op);
        break;
      case 'join':
      case 'create':
        joinDialog(op === 'create');
        break;
      case 'connect': {
        const name = $('#nick').value.trim();
        const code = key === 'join' ? parseRoomCode($('#code').value) : undefined;
        if (!name) return connectionNotice(notices.name);
        if (key === 'join' && !code)
          return connectionNotice(
            'সঠিক ৮ অক্ষরের কোড বা আমন্ত্রণের লিংক দিন।|Enter a valid 8-character code or invite link.',
          );
        if (!navigator.onLine) return connectionNotice('ইন্টারনেট সংযোগ নেই|Offline');
        save('name', name);
        connect({
          type: key,
          name,
          roomName: $('#roomName')?.value,
          preferredToken: load('token', 0),
          code,
          watch: $('#watch')?.checked,
          crossPlay: $('#crossPlay')?.checked,
        });
        break;
      }
      case 'continue': {
        const restore = readSession();
        if (restore) connect({ type: 'resume', ...restore });
        else {
          try {
            ({ g, mode, config, players } = restoreLocal(load('save', null)));
          } catch {
            return toast(
              'সেভটি পড়া যাচ্ছে না। নতুন খেলা শুরু করুন।|Damaged or incompatible save. Start a new game.',
            );
          }
          begin(true);
        }
        break;
      }
      case 'edit':
        editing = n;
        render();
        break;
      case 'pick':
        changePlayer({ [key]: Number(v) });
        break;
      case 'addBot':
        post({ type: 'bot', level: Number($('#botLevel').value) });
        break;
      case 'add':
        editing = players.length;
        players.push({
          ...newPlayer(editing),
          color: colors.findIndex((c, i) => !players.some((p) => p.color === i)),
          token: tokens.findIndex((c, i) => !players.some((p) => p.token === i)),
        });
        render();
        break;
      case 'remove':
        players.pop();
        editing = Math.min(editing, players.length - 1);
        render();
        break;
      case 'survival':
        if (config.rounds) applyConfig(settings({ ...config, rounds: 0 }));
        break;
      case 'fast':
        fastMatch();
        break;
      case 'preset':
        $('#fastRounds').value = num(n);
        highlightPreset();
        break;
      case 'applyFast': {
        const rounds = readRounds();
        if (!Number.isSafeInteger(rounds) || rounds < 1 || rounds > E.maxRounds) {
          $('#roundError').textContent = tr(
            roundRange() + ' এর মধ্যে পূর্ণসংখ্যা লিখুন।|Enter a whole number from ' + roundRange() + '.',
          );
          $('#fastRounds').setAttribute('aria-invalid', 'true');
          $('#fastRounds').focus();
          break;
        }
        if (rounds === config.rounds) popup.close();
        else applyConfig(settings({ ...config, rounds }));
        break;
      }
      case 'config':
        modal(
          'খেলার নিয়মাবলি|Match settings',
          configFields() + (!online() || host() ? btn('apply', 'সংরক্ষণ|Save', Check, 'primary wide') : ''),
        );
        if (online() && !host()) popup.querySelectorAll('input,select').forEach((el) => (el.disabled = true));
        break;
      case 'apply': {
        applyConfig(readConfig());
        break;
      }
      case 'ready':
        post({ type: 'ready' });
        break;
      case 'kick':
        post({ type: 'kick', uid: key });
        break;
      case 'copyCode':
      case 'copy': {
        const codeOnly = op === 'copyCode';
        if (shareStatus === 'pending') return toast(sharingMessages.pending);
        const usePublicLink = !STATIC_SITE && (shareStatus === 'ready' || session.viaPeer);
        const base = usePublicLink ? publicGame : location.origin + location.pathname;
        const link = codeOnly ? room.code : base + '?room=' + room.code;
        try {
          await navigator.clipboard.writeText(link);
          toast(codeOnly ? 'কোড কপি হয়েছে|Room code copied' : 'লিংক কপি হয়েছে|Invite link copied');
        } catch {
          modal(codeOnly ? 'রুম কোড|Room code' : 'আমন্ত্রণ|Invite', input('link', link));
          $('#link').select();
        }
        break;
      }
      case 'start':
        if (online()) post({ type: 'start' });
        else {
          if (players.some((p) => !p.name.trim())) return toast(notices.name);
          if (new Set(players.map((p) => p.name.trim().normalize().toLowerCase())).size !== players.length)
            return toast(notices.duplicate);
          save('token', players[0].token);
          save('name', players[0].name);
          begin();
        }
        break;
      case 'pause':
        if (animating) break;
        paused = !paused;
        clearTimeout(botTimer);
        if (!paused) {
          deadline = Date.now() + config.timer * 1000;
          transition();
        } else render();
        break;
      case 'leave':
        if (!online() && screen === 'lobby') exit();
        else
          modal(
            'খেলা ছাড়বেন?|Leave game?',
            (!online() ? '<p>' + tr('খেলাটি এই ডিভাইসে সংরক্ষিত থাকবে।|Saved on this device.') + '</p>' : '') +
              btn('exit', 'বের হন|Leave', LogOut, 'primary wide'),
          );
        break;
      case 'exit':
        exit();
        break;
      case 'again':
        begin();
        break;
      case 'lobby':
        if (online()) post({ type: 'again' });
        else {
          g = null;
          screen = 'lobby';
          popup.close();
          render();
        }
        break;
      case 'results':
        result();
        break;
      case 'counter':
        trading(g.trade.from);
        break;
      case 'debt':
        debtDialog();
        break;
      case 'magnify':
        modal(
          'বোর্ড|Board',
          '<div class="pan"><section class="board">' +
            board.map(tile).join('').replaceAll('id="piece', 'id="previewPiece') +
            '</section></div>',
          'mapView',
        );
        break;
      case 'model': {
        const { viewer } = await import('./viewer.js');
        if (!popup.open || !g) break;
        modal(
          board[n].name,
          '<canvas id="model" tabindex="0" aria-label="' +
            tr('ঘোরাতে টানুন|Drag to rotate') +
            '"></canvas><div class="row">' +
            btn('rotate:-1', '↶', null, '', false, 'বাঁ দিকে ঘোরান|Rotate left') +
            btn('rotate:1', '↷', null, '', false, 'ডান দিকে ঘোরান|Rotate right') +
            btn('scale:-1', '−', null, '', false, 'ছোট করুন|Zoom out') +
            btn('scale:1', '+', null, '', false, 'বড় করুন|Zoom in') +
            btn('tile:' + n, 'ফিরুন|Back') +
            '</div>',
        );
        viewer($('#model'), Number(board[n].art.slice(1)));
        break;
      }
      case 'rotate':
      case 'scale':
        $('#model').adjust(op, n);
        break;
      case 'betInfo': {
        const promotion = decks[g.card.deck][g.card.index][3] === 'promotion';
        modal(
          actions.invest,
          '<p>' +
            tr(
              promotion
                ? 'পুরস্কারের বদলে তিন রাউন্ড ব্যবসার ভাড়া ২৫% বাড়ান।|Give up the reward for 25% higher shop rents through the next three rounds.'
                : 'পুরস্কার ছাড়ুন। ৫৫% সম্ভাবনায় পাবেন ৳৮০০, নইলে কিছুই নয়।|Give up the reward. A 55% chance of receiving ৳800, otherwise nothing.',
            ) +
            '</p>' +
            btn(
              'act:invest',
              tr(actions.invest) + ' ' + tk(E.risk),
              Coins,
              'primary',
              g.players[g.turn].cash < E.risk,
            ),
        );
        break;
      }
      case 'confirm':
        modal(
          actions[key],
          '<p>' +
            (v
              ? tr(board[Number(v)].name) + ' · ' + tk(-cost(g, board[Number(v)], key))
              : tr('সব সম্পদ হারিয়ে খেলা থেকে বাদ পড়বেন।|Liquidate all assets and leave the match.')) +
            '</p>' +
            btn('act:' + key + (v ? ':' + v : ''), actions[key], Check, 'primary') +
            btn('close', actions.cancel, X),
        );
        break;
      case 'act':
        if ((!mine() && !(key === 'cancel' && localId() === g.trade?.from)) || animating || paused)
          return toast('অপেক্ষা করুন|Please wait');
        popup.close();
        panel = '';
        dispatch({ op: key, tile: Number(v) });
        break;
      case 'tile':
        if (!animating) tileInfo(n);
        break;
      case 'zoom':
        button.classList.toggle('zoomed');
        break;
      case 'portfolio':
        portfolio(n);
        break;
      case 'stations':
        modal(
          'গন্তব্য|Destination',
          board
            .filter((t) => t.kind === 'travel' && t.id !== g.players[g.turn].pos)
            .map((t) => btn('act:travel:' + t.id, t.name, MapPin, 'wide'))
            .join(''),
        );
        break;
      case 'trade':
        if (free()) trading();
        break;
      case 'offer': {
        const tileValue = (s) =>
          $('#' + s).value === 'null'
            ? null
            : $('#' + s).value === 'ticket'
              ? 'ticket'
              : Number($('#' + s).value);
        const give = tileValue('give'),
          take = tileValue('take'),
          money = Number($('#moneyOffer').value),
          to = Number($('#partner').value);
        if (
          (!give && money <= 0) ||
          (!take && money >= 0) ||
          !Number.isSafeInteger(money) ||
          money > g.players[actor(g)].cash ||
          -money > g.players[to].cash
        )
          return toast('দুই পক্ষের বৈধ প্রস্তাব দিন|Both sides must offer affordable assets');
        popup.close();
        panel = '';
        dispatch({ op: g.trade ? 'counter' : 'offer', give, take, money, to });
        break;
      }
      case 'deal':
        review();
        break;
      case 'panel':
        panel = key || '';
        render();
        break;
      case 'tab':
        tab = key;
        render();
        break;
      case 'send':
        say(chatDraft);
        break;
      case 'react':
        modal(
          'প্রতিক্রিয়া|Reactions',
          '<div class="wrap row">' +
            [
              '😍',
              '😂',
              '😱',
              '👏',
              'মামা, দাম কমান!|Lower the price, boss!',
              'কী চাল দিলা!|What a move!',
              'আজকে আমি কোটিপতি!|I’m rich today!',
              'আমারে বাঁচাও!|Help me out!',
              'ভাড়া দেন!|Rent, please!',
              'ব্যবসা ভালো যাচ্ছে!|Business is booming!',
              'ভাই, একটু ছাড় দেন!|How about a discount?',
              'এই জমিটা আমার লাগবেই!|I have to get this site!',
              'দেউলিয়া হয়ে গেলাম!|I went bankrupt!',
            ]
              .map((s) => btn('say', s))
              .join('') +
            '</div>',
        );
        break;
      case 'say':
        popup.close();
        say(button.textContent);
        break;
      case 'report': {
        const m = chat.find((a) => a.id === key);
        modal(
          m.name,
          btn('silence:' + m.from, 'মিউট|Mute', VolumeX) +
            (peerMatch() ? '' : btn('flag:' + key, 'রিপোর্ট|Report', Flag)),
        );
        break;
      }
      case 'flag':
        post({ type: 'report', id: key });
        popup.close();
        break;
      case 'silence':
        if (muted.has(key)) muted.delete(key);
        else muted.add(key);
        popup.close();
        feed();
        syncVoice(room.people, muted);
        break;
      case 'mic':
        muteMic();
        render();
        break;
      case 'voice':
        try {
          await toggleVoice(uid, post);
        } catch {
          toast('মাইক্রোফোন চালু হয়নি|Microphone unavailable');
        }
        break;
    }
  } catch (err) {
    console.warn(err);
    toast(notices.invalid);
  }
});
render();
if (invite) joinDialog();
if ('serviceWorker' in navigator)
  window.addEventListener('load', () =>
    navigator.serviceWorker
      .register('./offline.js')
      .catch(() => toast('অফলাইন ক্যাশ চালু হয়নি|Offline cache unavailable')),
  );
