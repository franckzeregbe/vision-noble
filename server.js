const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

http.createServer((req, res) => {
  let filePath = req.url === '/' ? '/Latrines.html' : req.url;
  filePath = path.join(__dirname, filePath);

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'text/plain';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Fichier non trouvé');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}).listen(PORT, '0.0.0.0', () => {
  console.log(`\n✅ Serveur actif sur http://localhost:${PORT}\n`);
  console.log('📱 Sur votre réseau local, accédez depuis un autre appareil à :');

  const interfaces = require('os').networkInterfaces();
  Object.values(interfaces).flat().forEach(iface => {
    if (iface.family === 'IPv4' && !iface.internal) {
      console.log(`   http://${iface.address}:${PORT}`);
    }
  });
});
