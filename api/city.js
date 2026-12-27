// Общая карта: метки без имени и фото.
import { CITY, J, read, safe } from './_lib/core.js';
export const GET = safe(async () => { const c = await read(CITY); return J({ items: (c?.v.items || []).map(({ o, ...x }) => x) }, 200, { 'cache-control': 'public, max-age=0, s-maxage=20, stale-while-revalidate=60' }); });
