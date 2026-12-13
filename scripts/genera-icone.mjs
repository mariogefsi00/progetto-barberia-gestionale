// Genera le icone dell app (sfondo nero, alone lavanda, B bianca, palo da barbiere).
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const svg = (size, pad = 0) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="a" cx="25%" cy="15%" r="80%">
      <stop offset="0" stop-color="#6b4fd8" stop-opacity=".95"/>
      <stop offset=".55" stop-color="#1d1438" stop-opacity=".65"/>
      <stop offset="1" stop-color="#05030a"/>
    </radialGradient>
    <pattern id="p" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="10" height="40" fill="#ff3b30"/><rect x="10" width="10" height="40" fill="#fff"/>
      <rect x="20" width="10" height="40" fill="#0a84ff"/><rect x="30" width="10" height="40" fill="#fff"/>
    </pattern>
  </defs>
  <rect width="512" height="512" fill="#05030a"/>
  <rect width="512" height="512" fill="url(#a)"/>
  <g transform="translate(${pad} ${pad}) scale(${(512 - 2 * pad) / 512})">
    <text x="215" y="355" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="300" fill="#fff">B</text>
    <rect x="370" y="130" width="46" height="250" rx="23" fill="url(#p)" stroke="rgba(255,255,255,.35)" stroke-width="5"/>
  </g>
</svg>`;

mkdirSync('public/icons', { recursive: true });
await sharp(Buffer.from(svg(512))).resize(512).png().toFile('public/icons/icon-512.png');
await sharp(Buffer.from(svg(512))).resize(192).png().toFile('public/icons/icon-192.png');
await sharp(Buffer.from(svg(512, 40))).resize(512).png().toFile('public/icons/icon-maskable-512.png');
await sharp(Buffer.from(svg(512))).resize(180).flatten({ background: '#05030a' }).png().toFile('public/icons/apple-touch-icon.png');
console.log('icone generate');
