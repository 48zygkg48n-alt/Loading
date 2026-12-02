const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8080;

const server = http.createServer((req, res) => {
  // ---- Endless stream: this response never ends ----
  if (req.url.startsWith('/forever')) {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Accel-Buffering': 'no', // disable proxy buffering (nginx-ish)
      'Connection': 'keep-alive'
    });
    res.write(' '); // flush headers + first byte immediately

    // Keep the TCP connection alive by sending a byte periodically.
    // We never call res.end(), so the request stays pending forever.
    const keepAlive = setInterval(() => {
      try { res.write(' '); } catch (_) { /* socket gone */ }
    }, 15000);

    req.on('close', () => clearInterval(keepAlive));
    req.on('error', () => clearInterval(keepAlive));
    return;
  }

  // ---- Normal page ----
  if (req.url === '/' || req.url === '/index.html') {
    fs.readFile(path.join(__dirname, 'index.html'), (err, data) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('internal error');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(data);
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('not found');
});

// Bind to 0.0.0.0 so Fly's proxy can reach the machine.
server.listen(PORT, '0.0.0.0', () => {
  console.log(`listening on 0.0.0.0:${PORT}`);
});
