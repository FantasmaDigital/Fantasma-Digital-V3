// Iconos del sitio: el logo en amarillo sobre fondo transparente, a partir de brand/logo.png.
// Uso: node tools/build-favicon.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync, inflateSync } from 'node:zlib';

const INK = [0xfa, 0xb6, 0x1e];
const publicDir = new URL('../public/', import.meta.url);

/** Canal alfa de un PNG RGBA de 8 bits sin entrelazado. */
function readAlpha(file) {
  const png = readFileSync(file);
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  if (png[24] !== 8 || png[25] !== 6 || png[28] !== 0) throw new Error('Se espera un PNG RGBA de 8 bits');
  const data = [];
  for (let at = 8; at < png.length; at += png.readUInt32BE(at) + 12)
    if (png.toString('latin1', at + 4, at + 8) === 'IDAT') data.push(png.subarray(at + 8, at + 8 + png.readUInt32BE(at)));

  const raw = inflateSync(Buffer.concat(data));
  const stride = width * 4;
  const pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const left = x >= 4 ? pixels[y * stride + x - 4] : 0;
      const up = y ? pixels[(y - 1) * stride + x] : 0;
      const corner = y && x >= 4 ? pixels[(y - 1) * stride + x - 4] : 0;
      const guess = left + up - corner;
      const [a, b, c] = [left, up, corner].map((value) => Math.abs(guess - value));
      const paeth = a <= b && a <= c ? left : b <= c ? up : corner;
      const predicted = [0, left, up, (left + up) >> 1, paeth][filter];
      pixels[y * stride + x] = raw[y * (stride + 1) + 1 + x] + predicted;
    }
  }
  return { width, height, at: (x, y) => pixels[y * stride + x * 4 + 3] / 255 };
}

/** Recorta el logo a lo que realmente pinta. */
function bounds(image) {
  const box = { left: image.width, top: image.height, right: 0, bottom: 0 };
  for (let y = 0; y < image.height; y++)
    for (let x = 0; x < image.width; x++)
      if (image.at(x, y) > 0.05) {
        box.left = Math.min(box.left, x);
        box.top = Math.min(box.top, y);
        box.right = Math.max(box.right, x + 1);
        box.bottom = Math.max(box.bottom, y + 1);
      }
  return box;
}

const logo = readAlpha(new URL('brand/logo.png', publicDir));
const box = bounds(logo);

function chunk(type, body) {
  const head = Buffer.alloc(4);
  head.writeUInt32BE(body.length);
  const content = Buffer.concat([Buffer.from(type), body]);
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(content));
  return Buffer.concat([head, content, tail]);
}

/**
 * PNG cuadrado de `size` px; `margin` es la fracción libre a cada lado.
 * Sin `background` queda transparente.
 */
function icon(size, margin, background) {
  const scale = (size * (1 - margin * 2)) / Math.max(box.right - box.left, box.bottom - box.top);
  const offsetX = (size - (box.right - box.left) * scale) / 2;
  const offsetY = (size - (box.bottom - box.top) * scale) / 2;
  const channels = background ? 3 : 4;
  const raw = Buffer.alloc((size * channels + 1) * size);
  const samples = 8;

  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let cover = 0;
      for (let j = 0; j < samples; j++)
        for (let i = 0; i < samples; i++) {
          const sx = Math.floor(box.left + (x + (i + 0.5) / samples - offsetX) / scale);
          const sy = Math.floor(box.top + (y + (j + 0.5) / samples - offsetY) / scale);
          if (sx >= box.left && sx < box.right && sy >= box.top && sy < box.bottom) cover += logo.at(sx, sy);
        }
      cover /= samples * samples;
      const at = y * (size * channels + 1) + 1 + x * channels;
      INK.forEach((ink, c) => (raw[at + c] = background ? Math.round(background[c] + (ink - background[c]) * cover) : ink));
      if (!background) raw[at + 3] = Math.round(cover * 255);
    }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, background ? 2 : 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Un .ico con varias medidas, cada una guardada como PNG. */
function ico(sizes) {
  const images = sizes.map((size) => icon(size, 0.02));
  const header = Buffer.alloc(6 + sizes.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  images.forEach((image, i) => {
    const entry = 6 + i * 16;
    header.set([sizes[i] % 256, sizes[i] % 256], entry);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(image.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += image.length;
  });
  return Buffer.concat([header, ...images]);
}

writeFileSync(new URL('favicon.ico', publicDir), ico([16, 32, 48]));
writeFileSync(new URL('brand/icon-192.png', publicDir), icon(192, 0.02));
// iOS no admite transparencia: aquí va sobre el oscuro del sitio.
writeFileSync(new URL('brand/apple-touch-icon.png', publicDir), icon(180, 0.14, [0x04, 0x04, 0x06]));
console.log('Iconos generados en public/');
