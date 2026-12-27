// Журнал хранится только на этом устройстве.
const db = () => new Promise((a, b) => { const r = indexedDB.open('tutin', 1); r.onupgradeneeded = () => r.result.createObjectStore('log', { keyPath: 'id' }); r.onsuccess = () => a(r.result); r.onerror = () => b(r.error); });
const tx = async (mode, f) => { const d = await db(); return new Promise((a, b) => { const t = d.transaction('log', mode), q = f(t.objectStore('log')); t.oncomplete = () => { d.close(); a(q.result); }; t.onerror = t.onabort = () => { d.close(); b(t.error); }; }); };
export const all = () => tx('readonly', (s) => s.getAll()).then((l) => l.sort((a, b) => b.at - a.at)), put = (x) => tx('readwrite', (s) => s.put(x)), del = (id) => tx('readwrite', (s) => s.delete(id));
