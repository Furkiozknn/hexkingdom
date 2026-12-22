// Her şeyi tek bir HTML dosyasına toplar: node tools/build.mjs → dist/hexkingdom.html
import esbuild from 'esbuild'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
const R = path.resolve(import.meta.dirname, '..'), rd = f => fs.readFileSync(path.join(R, f));
const js = (await esbuild.build({ entryPoints: [R + '/src/main.js'], bundle: true, minify: true, format: 'esm', write: false, target: 'es2022', legalComments: 'none' })).outputFiles[0].text.replaceAll('</script', '<\\/script');
const files = fs.readdirSync(R + '/assets').filter(f => /\.(glb|png)$/.test(f)), dir = {}, parts = []; let off = 0;
for (const f of files) { let b = rd('assets/' + f); dir[f] = [off, b.length]; const pad = (4 - b.length % 4) % 4; parts.push(b, Buffer.alloc(pad)); off += b.length + pad; }
let head = Buffer.from(JSON.stringify(dir)); const h = Buffer.alloc(4); while (head.length % 4) head = Buffer.concat([head, Buffer.from(' ')]); h.writeUInt32LE(head.length);
const pack = zlib.gzipSync(Buffer.concat([h, head, ...parts]), { level: 9 }).toString('base64');
const font = (fam, dirn, w) => ['latin', 'latin-ext'].map(s => `@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${rd(`node_modules/@fontsource/${dirn}/files/${dirn}-${s}-${w}-normal.woff2`).toString('base64')}) format("woff2");unicode-range:${s === 'latin' ? 'U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+2212' : 'U+0100-0130,U+0132-0151,U+0154-02AF,U+1E00-1EFF'}}`).join('');
const fonts = [500, 700, 800].map(w => font('Alegreya Sans', 'alegreya-sans', w)).join('') + font('Grenze Gotisch', 'grenze-gotisch', 700);
let html = rd('src/index.html').toString(); for (const [k, v] of [['/*FONTS*/', fonts], ['/*CSS*/', rd('src/style.css').toString()], ['/*PACK*/', pack], ['/*JS*/', js]]) html = html.replace(k, () => v);
fs.mkdirSync(R + '/dist', { recursive: true }); fs.writeFileSync(R + '/dist/hexkingdom.html', html); console.log('dist/hexkingdom.html', (html.length / 1e6).toFixed(2) + ' MB');
