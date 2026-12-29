// Prayer times worked out on the device from the sun's position for that very day and place; nothing is looked up.
// The angles are the ones Jordan's Ministry of Awqaf uses: dawn and night at 18 degrees, sunset kept five minutes safe.
const rad = Math.PI / 180, sin = (d) => Math.sin(d * rad), cos = (d) => Math.cos(d * rad), tan = (d) => Math.tan(d * rad), fix = (a, n) => ((a % n) + n) % n;
export const AMMAN = { lat: 31.9539, lng: 35.9106 };
export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
function sun(jd) {
  const d = jd - 2451545, g = fix(357.529 + 0.98560028 * d, 360), q = fix(280.459 + 0.98564736 * d, 360), l = q + 1.915 * sin(g) + 0.02 * sin(2 * g), e = 23.439 - 0.00000036 * d, ra = fix(Math.atan2(cos(e) * sin(l), cos(l)) / rad / 15, 24);
  let eq = q / 15 - ra; if (eq > 12) eq -= 24; if (eq < -12) eq += 24; return { dec: Math.asin(sin(e) * sin(l)) / rad, eq };
}
/** minutes since midnight for one day ('YYYY-MM-DD'); `zone` is the hours ahead of UTC on that day, `shift` the minutes someone added or took away */
export function prayerTimes(day, { lat, lng } = AMMAN, zone = -new Date(`${day}T12:00:00`).getTimezoneOffset() / 60, shift = {}) {
  const [y, m, d] = day.split('-').map(Number), jd = Date.UTC(y, m - 1, d) / 864e5 + 2440587.5 - lng / 360;
  const noon = (t) => fix(12 - sun(jd + t).eq, 24), at = (angle, t, before) => { const { dec } = sun(jd + t), c = (-sin(angle) - sin(dec) * sin(lat)) / (cos(dec) * cos(lat)); return Math.abs(c) > 1 ? NaN : noon(t) + ((before ? -1 : 1) * Math.acos(c)) / rad / 15; };
  const shade = (t) => { const { dec } = sun(jd + t); return at(-Math.atan(1 / (1 + tan(Math.abs(lat - dec)))) / rad, t); }, local = (h) => Math.round((h + zone - lng / 15) * 60);
  const raw = { fajr: at(18, 5 / 24, true), sunrise: at(0.833, 6 / 24, true), dhuhr: noon(0.5), asr: shade(13 / 24), maghrib: at(0.833, 18 / 24) + 5 / 60, isha: at(18, 18 / 24) };
  return Object.fromEntries(Object.entries(raw).map(([k, h]) => [k, Number.isFinite(h) ? local(h) + (shift[k] || 0) : null]));
}
/** the place to use: the one saved, or Amman for a clock set to Jordan; elsewhere nothing is guessed */
export const placeOf = (prefs = {}) => prefs.place || (Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Amman' ? AMMAN : null);
/** the next prayer after a minute of the day; after the night prayer it is tomorrow's dawn */
export function nextPrayer(times, minute, tomorrow) { const k = PRAYERS.find((p) => times[p] != null && times[p] > minute); return k ? { key: k, left: times[k] - minute } : tomorrow?.fajr != null ? { key: 'fajr', left: 1440 - minute + tomorrow.fajr, tomorrow: true } : null; }
