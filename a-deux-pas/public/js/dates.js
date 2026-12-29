// Calculs de dates, toujours en jours du calendrier local.
export const pad = (n) => String(n).padStart(2, '0');
export const iso = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const utc = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
export const days = (a, b) => utc(b) - utc(a);
export const valid = (s) => /^\d{4}-\d\d-\d\d$/.test(s || '') && iso(parse(s)) === s;
export const plus = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
/** prochain anniversaire d'une date : {date, dans, ans} */
export function yearly(s, from = iso()) {
  const [y, m, d] = s.split('-').map(Number), now = parse(from).getFullYear();
  for (let k = now; ; k++) {
    const last = new Date(k, m, 0).getDate(), c = `${k}-${pad(m)}-${pad(Math.min(d, last))}`;
    if (days(from, c) >= 0 && k >= y) return { date: c, dans: days(from, c), ans: k - y };
  }
}
/** durée lisible : « 2 ans et 3 mois » */
export function since(s, to = iso()) {
  const a = parse(s), b = parse(to); if (b < a) return '';
  let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth(); if (b.getDate() < a.getDate()) m--;
  const y = Math.floor(m / 12), r = m % 12, p = (n, w) => `${n} ${w}${n > 1 && w !== 'mois' ? 's' : ''}`;
  if (!m) { const d = days(s, to); return p(d, 'jour'); }
  return [y && p(y, 'an'), r && p(r, 'mois')].filter(Boolean).join(' et ');
}
export const long = (s, o = { day: 'numeric', month: 'long', year: 'numeric' }) => parse(s).toLocaleDateString('fr-FR', o).replace(/^1 /, '1er ');
export const jours = (n) => n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : `dans ${n} jours`;
export const hour = (tz) => { try { return +new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: tz }).format(new Date()) % 24; } catch { return new Date().getHours(); } };
export const clock = (tz) => { try { return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: tz }).format(new Date()); } catch { return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(new Date()); } };
export const ciel = (h) => h >= 21 || h < 6 ? 'nuit' : h < 9 ? 'aube' : h >= 18 ? 'soir' : '';
