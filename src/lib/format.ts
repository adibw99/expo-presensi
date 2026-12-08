const timeZone = 'Asia/Jakarta';
const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
const clockFormat = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });

export function today(now = new Date()) {
  const parts = dayFormat.formatToParts(now);
  const get = (kind: string) => parts.find(({ type }) => type === kind)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function dateLabel(date: string, weekday?: 'long' | 'short') {
  return new Intl.DateTimeFormat('id-ID', { timeZone, weekday, day: 'numeric', month: weekday === 'short' ? 'short' : 'long', year: 'numeric' })
    .format(new Date(`${date}T12:00:00+07:00`));
}

export function clock(now: Date) {
  return clockFormat.format(now);
}

export function monthLabel(month: string) {
  return new Intl.DateTimeFormat('id-ID', { timeZone, month: 'long', year: 'numeric' }).format(new Date(`${month}-01T12:00:00+07:00`));
}

export function shiftMonth(month: string, offset: number) {
  const date = new Date(`${month}-01T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 7);
}

export function timeLabel(time?: string | null) {
  return time?.slice(0, 5) || '—:—';
}

export function duration(minutes: number) {
  const rounded = Math.round(minutes);
  return `${Math.floor(rounded / 60)} jam ${rounded % 60} menit`;
}

export function validDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T12:00:00Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === date;
}

export function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]?.toUpperCase()).join('') || 'P';
}

export function distanceMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  const rad = (x: number) => x * Math.PI / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2
    + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}
