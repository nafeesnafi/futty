// Download and prepare the sky photographs for Gorilla Bahini (dev only; the results are committed).
// Usage: node tools/fetch-sky.js [preset ...]
// For each time/weather preset: the Poly Haven HDRI (CC0) at 1k (.hdr, image-based lighting) and a background
// image made from the 4k .hdr: the upper 56% of the panorama (sky down to about 10 degrees below the horizon),
// stored as JPG with an invertible curve y = x / (1 + x) (x = radiance * encK, sRGB encoded), so the game can
// recover linear radiance and tone-map the sky together with the scene. Also measures the sun (direction,
// colour) and sky brightness with the same code the game uses (js/sky.js) and writes sky.json + LICENSE.txt.
// Needs: network access to api.polyhaven.com / dl.polyhaven.org, ImageMagick `convert`.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

require(path.join(__dirname, '../games/vanguard/js/sky.js'));
const T = globalThis.VG.Sky._test;
const OUT = path.join(__dirname, '../games/vanguard/assets/sky');
const CACHE = process.env.SKY_CACHE || path.join(os.tmpdir(), 'vg-sky-cache');
const CROP = 0.5625; // fraction of the panorama height kept for the background (top down)

// curl honours the HTTPS proxy settings of the machine (node's https does not)
function get(url) {
  return Promise.resolve(execFileSync('curl', ['-sfL', '--retry', '3', '-A', 'vg-fetch-sky', url], { maxBuffer: 1 << 30 }));
}
async function cached(url) {
  fs.mkdirSync(CACHE, { recursive: true });
  const f = path.join(CACHE, path.basename(url));
  if (!fs.existsSync(f)) { process.stdout.write('  download ' + path.basename(url) + '\n'); fs.writeFileSync(f, await get(url)); }
  return fs.readFileSync(f);
}
const srgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

function background(img, encK, file, width) {
  const { width: w, height: h, data } = img;
  const H = Math.round(h * CROP);
  const buf = Buffer.alloc(w * H * 3);
  for (let i = 0; i < w * H * 3; i++) {
    const x = data[i] * encK;
    buf[i] = Math.round(255 * srgb(Math.min(0.985, x / (1 + x))));
  }
  const ppm = file + '.ppm';
  fs.writeFileSync(ppm, Buffer.concat([Buffer.from(`P6 ${w} ${H} 255\n`), buf]));
  execFileSync('convert', [ppm, '-filter', 'Lanczos', '-resize', width + 'x', '-sampling-factor', '4:2:0', '-strip', '-interlace', 'JPEG', '-quality', '86', file]);
  fs.unlinkSync(ppm);
}

(async () => {
  const only = process.argv.slice(2);
  for (const preset of T.WX) {
    if (only.length && only.indexOf(preset) < 0) continue;
    const id = T.PRESETS[preset].hdri;
    console.log(preset, id);
    const files = JSON.parse(await get('https://api.polyhaven.com/files/' + id));
    const dir = path.join(OUT, preset);
    fs.mkdirSync(dir, { recursive: true });
    const hdr1 = await cached(files.hdri['1k'].hdr.url);
    fs.writeFileSync(path.join(dir, 'sky_1k.hdr'), hdr1);
    const a = T.analyseSky(T.decodeRGBE(hdr1));
    const encK = 0.3 / a.skyMean;
    const big = T.decodeRGBE(await cached(files.hdri['4k'].hdr.url));
    background(big, encK, path.join(dir, 'bg_4k.jpg'), 4096);
    background(big, encK, path.join(dir, 'bg_2k.jpg'), 2048);
    const info = Object.assign({ hdri: id, source: 'https://polyhaven.com/a/' + id, crop: CROP, encK: Math.round(encK * 1e5) / 1e5 }, a);
    fs.writeFileSync(path.join(dir, 'sky.json'), JSON.stringify(info, null, 1) + '\n');
    fs.writeFileSync(path.join(dir, 'LICENSE.txt'),
      `Sky: "${id}" by Poly Haven, https://polyhaven.com/a/${id}\n` +
      'License: CC0 1.0 Universal (public domain), https://creativecommons.org/publicdomain/zero/1.0/\n' +
      'Files: sky_1k.hdr is the original 1k HDRI; bg_4k.jpg / bg_2k.jpg are derived from the 4k HDRI by tools/fetch-sky.js\n' +
      '(upper part of the panorama, radiance encoded as x / (1 + x)).\n');
    console.log('  ', JSON.stringify(info));
  }
})().catch((e) => { console.error(e); process.exit(1); });
