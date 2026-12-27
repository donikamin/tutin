// Ветер и пыль PM2.5 от Open-Meteo. Координаты округляем примерно до километра.
export async function air(lat, lng, at) {
  if (Date.now() - at > 6.5 * 864e5 || at > Date.now() + 36e5) return null;
  const q = `latitude=${lat.toFixed(2)}&longitude=${lng.toFixed(2)}&past_days=7&forecast_days=1&timeformat=unixtime&timezone=GMT`, get = (u) => fetch(u, { signal: AbortSignal.timeout(9000) }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const [w, a] = await Promise.all([get(`https://api.open-meteo.com/v1/forecast?${q}&hourly=wind_speed_10m,wind_direction_10m&wind_speed_unit=ms`), get(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&hourly=pm2_5`).catch(() => null)]);
  const near = (h) => h.time.reduce((b, t, i) => (Math.abs(t * 1000 - at) < Math.abs(h.time[b] * 1000 - at) ? i : b), 0), i = near(w.hourly); return { speed: w.hourly.wind_speed_10m[i], from: w.hourly.wind_direction_10m[i], pm: a ? a.hourly.pm2_5[near(a.hourly)] : null };
}
// точка на расстоянии km по направлению deg
export function ahead(lat, lng, deg, km) { const r = Math.PI / 180, d = km / 6371, a = lat * r, b = deg * r, la = Math.asin(Math.sin(a) * Math.cos(d) + Math.cos(a) * Math.sin(d) * Math.cos(b)), lo = lng * r + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(a), Math.cos(d) - Math.sin(a) * Math.sin(la)); return [la / r, lo / r]; }
