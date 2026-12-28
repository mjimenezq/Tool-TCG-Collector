import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
export const f = id => 'img/' + id.replace(/[^\w.-]/g, m => '~' + m.charCodeAt(0)) + '.webp';
mkdirSync('img', { recursive: true }); mkdirSync('mod', { recursive: true });
export const baja = async (url, a) => { if (!existsSync(a)) writeFileSync(a, Buffer.from(await (await fetch(url)).arrayBuffer())); };
