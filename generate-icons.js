const { createCanvas } = require('canvas');
const fs = require('fs');

function generateIcon(size) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const r = size * 0.22;
  const cx = size / 2;
  const cy = size / 2;

  // Fond bleu
  ctx.fillStyle = '#2D8A56';
  ctx.fillRect(0, 0, size, size);

  // Rond blanc
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();

  // V simple
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.3, cy - r * 0.1);
  ctx.lineTo(cx, cy + r * 0.4);
  ctx.lineTo(cx + r * 0.3, cy - r * 0.1);
  ctx.strokeStyle = '#2D8A56';
  ctx.lineWidth = size * 0.04;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  return canvas.toBuffer('image/png');
}

try {
  fs.writeFileSync('icon-192.png', generateIcon(192));
  fs.writeFileSync('icon-512.png', generateIcon(512));
  console.log('Icons generated!');
} catch(e) {
  console.log('canvas not available, creating placeholder icons...');
  // Fallback: create a simple 1x1 pixel PNG as placeholder
  const pngHeader = Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]);
  fs.writeFileSync('icon-192.png', pngHeader);
  fs.writeFileSync('icon-512.png', pngHeader);
  console.log('Placeholder icons created. Replace with real icons.');
}
