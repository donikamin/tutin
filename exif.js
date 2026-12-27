// Время и место из самого фото, если камера их записала.
export async function exif(file) {
  try {
    const v = new DataView(await file.slice(0, 262144).arrayBuffer()); if (v.getUint16(0) !== 0xffd8) return {};
    let o = 2; while (o < v.byteLength - 10) { const m = v.getUint16(o), l = v.getUint16(o + 2); if (m === 0xffe1 && v.getUint32(o + 4) === 0x45786966) return parse(v, o + 10); if ((m & 0xff00) !== 0xff00) break; o += 2 + l; }
  } catch {} return {};
}
function parse(v, t) {
  const le = v.getUint16(t) === 0x4949, u16 = (o) => v.getUint16(o, le), u32 = (o) => v.getUint32(o, le), out = {};
  const dir = (o) => { const r = {}, n = u16(o); for (let i = 0; i < n; i++) { const e = o + 2 + i * 12; r[u16(e)] = { n: u32(e + 4), at: e + 8 }; } return r; };
  const str = (e) => { let s = ''; const p = e.n > 4 ? t + u32(e.at) : e.at; for (let i = 0; i < e.n - 1; i++) s += String.fromCharCode(v.getUint8(p + i)); return s; };
  const deg = (e) => { const p = t + u32(e.at), q = (i) => u32(p + i * 8) / (u32(p + i * 8 + 4) || 1); return q(0) + q(1) / 60 + q(2) / 3600; };
  const a = dir(t + u32(t + 4));
  if (a[0x8769]) { const s = dir(t + u32(a[0x8769].at)), d = s[0x9003] && str(s[0x9003]).match(/(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/); if (d) out.at = new Date(+d[1], d[2] - 1, +d[3], +d[4], +d[5], +d[6]).getTime(); }
  if (a[0x8825]) { const g = dir(t + u32(a[0x8825].at)); if (g[2] && g[4]) { const la = deg(g[2]) * (g[1] && str(g[1]) === 'S' ? -1 : 1), lo = deg(g[4]) * (g[3] && str(g[3]) === 'W' ? -1 : 1); if (la || lo) Object.assign(out, { lat: la, lng: lo }); } }
  return out;
}
