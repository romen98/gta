const $ = id => document.getElementById(id);
const defaults = { lang: 'uk', size: 'normal', bg: 'red' };
let saved = {};
try { saved = JSON.parse(localStorage.getItem('wixside')) || {}; } catch (e) {}
const state = { ...defaults, ...saved };

// приблизна оцінка, а не точний тест
function check() {
  if (!$('result')) return;
  const n = id => Number($(id).value);
  const cpu = n('cpu'), gpu = n('gpu'), ram = n('ram');
  const spare = gpu - (2 + n('res') + n('gfx'));
  const en = state.lang === 'en';
  const tips = [];
  if (spare < 0) tips.push(en ? 'Lower graphics or resolution, or get a better graphics card.' : 'Знизь графіку чи роздільну здатність або постав кращу відеокарту.');
  if (cpu < 2) tips.push(en ? 'The processor may stutter in crowded places.' : 'Процесор може гальмувати там, де багато гравців.');
  if (ram < 2) tips.push(en ? '16 GB of RAM is recommended.' : 'Бажано мати 16 GB оперативної пам’яті.');
  if (!n('disk')) tips.push(en ? 'An HDD loads the city slowly, use an SSD.' : 'З HDD місто довго прогружається, краще SSD.');
  let level = 'good';
  if (spare < 0 || cpu < 2 || ram < 2 || !n('disk')) level = 'mid';
  if (spare < -1 || ram < 1 || gpu === 0) level = 'bad';
  const titles = {
    good: ['Лагів не повинно бути', 'You should not have lags'],
    mid: ['Можливі лаги', 'Some lags are possible'],
    bad: ['Будуть лаги', 'Expect lags']
  };
  $('result').className = 'result ' + level;
  $('result').innerHTML = '<strong>' + titles[level][en ? 1 : 0] + '</strong>' + tips.join('<br>');
}

function apply() {
  $(state.lang).checked = true;
  document.body.dataset.size = state.size;
  document.body.dataset.bg = state.bg;
  for (const key in state) {
    if (key !== 'lang' && $(key)) $(key).value = state[key];
  }
  check();
}

function save() {
  try { localStorage.setItem('wixside', JSON.stringify(state)); } catch (e) {}
  apply();
}

document.querySelectorAll('[name=lang]').forEach(r => r.onchange = () => { state.lang = r.id; save(); });
document.querySelectorAll('select').forEach(s => s.onchange = () => { state[s.id] = s.value; save(); });
if ($('reset')) $('reset').onclick = () => { localStorage.removeItem('wixside'); location.reload(); };

apply();

// Імітація онлайну: число залежить тільки від часу, тому однакове в усіх
const badge = document.createElement('div');
badge.className = 'online';
badge.innerHTML = '<i></i><span class="uk">Онлайн:</span><span class="en">Online:</span><b></b>';
document.body.appendChild(badge);

// [година за Києвом, скільки людей]: ніч 23:00–08:00 не більше 50, день не більше 500
const hours = [[0, 40], [3, 22], [6, 18], [8, 45], [19, 475], [23, 45], [24, 40]];
const kyiv = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

// «випадкове» число від 0 до 1, але однакове в усіх відвідувачів
const rand = n => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };

function count(time) {
  const tick = 15000;                               // перевіряємо кожні 15 секунд
  let last = Math.floor(time / tick);
  // зміни стаються у випадкові моменти, але не рідше ніж раз на 4 хвилини
  while (last % 16 !== 0 && rand(last) > 0.25) last--;
  const [h, m] = kyiv.format(last * tick).split(':').map(Number);
  const hour = h + m / 60;
  const i = hours.findIndex(p => p[0] > hour);
  const [h1, v1] = hours[i - 1], [h2, v2] = hours[i];
  const base = v1 + (v2 - v1) * (hour - h1) / (h2 - h1);
  const night = h >= 23 || h < 8;
  const noise = (rand(last + 0.5) - 0.5) * (night ? 6 : 14);
  let value = Math.round(base + noise);
  // парність залежить від чотирихвилинки, тож число точно не стоїть довше 4 хвилин
  if (value % 2 !== Math.floor(last / 16) % 2) value--;
  return Math.min(night ? 50 : 500, value);
}

const number = badge.querySelector('b');
let shown = count(Date.now()), target = shown, counting;
number.textContent = shown;

function online() {
  const next = count(Date.now());
  if (next === target) return;
  target = next;
  // як на Твічі: швидко перебирає по одному, цифри прокручуються
  clearInterval(counting);
  counting = setInterval(() => {
    const step = Math.sign(target - shown);
    if (!step) return clearInterval(counting);
    shown += step;
    number.textContent = shown;
    number.animate([{ transform: `translateY(${step * 9}px)`, opacity: .2 }, { transform: 'none', opacity: 1 }], 45);
  }, 50);
}
setInterval(online, 1000);
