// Живая камера: кадр за кадром через ту же нейросеть на устройстве.
import { look } from './brain.js';
import { eyes } from './eyes.js';
export async function live(v, T, ico, onShot) {
  v.className = 'live'; v.innerHTML = `<div class="cam2"><video playsinline muted autoplay></video><canvas></canvas><div class="lab" role="status"><b>${T.loading}</b><i></i></div></div><div class="lc"><p>${T.liveP}</p><div class="acts"><button class="btn" disabled>${ico('cam')}${T.liveShot}</button><a class="btn two" href="#/shot">${T.liveOff}</a></div></div>`;
  const vid = v.querySelector('video'), cv = v.querySelector('canvas'), lab = v.querySelector('.lab'), btn = v.querySelector('button'); let on = true, st;
  const stop = () => { on = false; st?.getTracks().forEach((t) => t.stop()); };
  (async () => {
    try { st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false }); if (!on) return stop(); vid.srcObject = st; await vid.play(); } catch (e) { if (!on) return; stop(); v.querySelector('.cam2').innerHTML = `<p class="no">${T.liveNo}</p>`; btn.remove(); return; }
    btn.disabled = false; let p = null; const snap = document.createElement('canvas');
    btn.onclick = () => { snap.width = vid.videoWidth; snap.height = vid.videoHeight; snap.getContext('2d').drawImage(vid, 0, 0); snap.toBlob((b) => { stop(); onShot(b); }, 'image/jpeg', .92); };
    const f = document.createElement('canvas'); while (on) { if (document.hidden || !vid.videoWidth) { await new Promise((r) => setTimeout(r, 400)); continue; }
      const k = 480 / Math.max(vid.videoWidth, vid.videoHeight); f.width = vid.videoWidth * k; f.height = vid.videoHeight * k; f.getContext('2d').drawImage(vid, 0, 0, f.width, f.height); let o; try { o = await look(f); } catch { if (on) lab.innerHTML = `<b>${T.failH}</b>`; break; } if (!on) break;
      p = p ? p.map((x, i) => x * .45 + o.p[i] * .55) : o.p; const m = p.indexOf(Math.max(...p)), key = p[m] < .6 ? 'unsure' : ['smoke', 'steam', 'clear'][m]; lab.className = 'lab ' + key; lab.innerHTML = `<b>${key === 'unsure' ? T.unsure : T.cls[key]}</b><i style="--p:${p[m].toFixed(2)}"></i>`;
      cv.width = f.width; cv.height = f.height; const g = cv.getContext('2d'); if (key === 'smoke' || key === 'steam') g.drawImage(eyes(f, o.heat, f.width, f.height, false), 0, 0); await new Promise((r) => setTimeout(r, 60)); }
  })(); return stop;
}
