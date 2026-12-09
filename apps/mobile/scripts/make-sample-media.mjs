// Generates the media files for the built-in sample chat (src/sample/).
// Dev tool, run once:  node apps/mobile/scripts/make-sample-media.mjs
// Needs ffmpeg on PATH. The outputs are committed, so building the app
// doesn't need ffmpeg.
//
// Everything is synthetic (gradients, test patterns, tones): no real photos
// or voices of anyone.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'sample');
mkdirSync(OUT, { recursive: true });

// ffmpeg's drawtext wants the colon in "C:" escaped.
const FONT = process.platform === 'win32'
  ? 'C\\:/Windows/Fonts/arialbd.ttf'
  : '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';

const ff = (...args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });

const label = (text, size = 64) =>
  `drawtext=fontfile='${FONT}':text='${text}':fontsize=${size}:fontcolor=white:` +
  `shadowcolor=black@0.5:shadowx=3:shadowy=3:x=(w-tw)/2:y=h-th-80`;

// Photos: a two-color gradient with a caption, like a holiday snap.
const photos = [
  ['IMG-20241206-WA0001.jpg', '0x0ea5e9', '0xfde68a', 'Baga Beach'],
  ['IMG-20241206-WA0002.jpg', '0xf97316', '0x7c3aed', 'Sunset at Chapora'],
  ['IMG-20241207-WA0004.jpg', '0x16a34a', '0x064e3b', 'Dudhsagar Falls'],
  ['IMG-20241208-WA0006.jpg', '0xdc2626', '0xfacc15', 'Fish thali'],
];
for (const [name, c0, c1, caption] of photos) {
  ff('-f', 'lavfi', '-i', `gradients=s=720x960:c0=${c0}:c1=${c1}:x0=0:y0=0:x1=720:y1=960:d=1`,
    '-frames:v', '1', '-vf', label(caption), '-q:v', '5', join(OUT, name));
}

// A 4-second video with sound.
ff('-f', 'lavfi', '-i', 'testsrc2=s=480x640:d=4:r=24',
  '-f', 'lavfi', '-i', 'sine=f=440:d=4',
  '-vf', label('Boat ride', 48),
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '32', '-preset', 'veryslow',
  '-c:a', 'aac', '-b:a', '48k', '-shortest', '-movflags', '+faststart',
  join(OUT, 'VID-20241207-WA0003.mp4'));

// A 6-second "voice note": a soft tone that rises and falls.
ff('-f', 'lavfi', '-i', 'aevalsrc=0.25*sin(2*PI*(220+60*sin(2*PI*0.5*t))*t)*(0.6+0.4*sin(2*PI*3*t)):d=6:s=22050',
  '-c:a', 'aac', '-b:a', '32k', join(OUT, 'AUD-20241207-WA0005.m4a'));

// A one-page PDF, written by hand (a PDF is text plus a byte-offset table).
// Saved without spaces in the name (asset paths with spaces are fragile);
// the app shares it as "Goa itinerary.pdf".
function makePdf(lines) {
  const text = lines.map((l, i) => `BT /F1 ${i === 0 ? 20 : 13} Tf 60 ${740 - i * 26} Td (${l}) Tj ET`).join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(text)} >>\nstream\n${text}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return pdf;
}
writeFileSync(join(OUT, 'goa-itinerary.pdf'), makePdf([
  'Goa Trip - Itinerary',
  'Fri 6 Dec   Arrive, Baga Beach, dinner at Britto\'s',
  'Sat 7 Dec   Boat ride, Dudhsagar Falls day trip',
  'Sun 8 Dec   Old Goa churches, fish thali lunch',
  'Mon 9 Dec   Fly back 14:30',
]));

for (const f of [...photos.map((p) => p[0]), 'VID-20241207-WA0003.mp4', 'AUD-20241207-WA0005.m4a', 'goa-itinerary.pdf']) {
  console.log(`${f}  ${(statSync(join(OUT, f)).size / 1024).toFixed(0)} KB`);
}
