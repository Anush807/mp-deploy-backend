const WebSocket = require('ws');
const http = require('http');

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('WebSocket server running');
});

const wss = new WebSocket.Server({ server });

let streamer = null;
const viewers = new Set();

wss.on('connection', (ws, req) => {
  console.log('New connection from:', req.socket.remoteAddress);

  // First connection is streamer, rest are viewers
  if (!streamer) {
    streamer = ws;
    console.log('Streamer connected');
    
    ws.on('message', (data) => {
      // Relay stream data to all viewers
      viewers.forEach((viewer) => {
        if (viewer.readyState === WebSocket.OPEN) {
          viewer.send(data);
        }
      });
    });

    ws.on('close', () => {
      console.log('Streamer disconnected');
      streamer = null;
      // Notify viewers
      viewers.forEach((viewer) => {
        if (viewer.readyState === WebSocket.OPEN) {
          viewer.close();
        }
      });
      viewers.clear();
    });
  } else {
    // This is a viewer
    viewers.add(ws);
    console.log(`Viewer connected. Total viewers: ${viewers.size}`);

    ws.on('close', () => {
      viewers.delete(ws);
      console.log(`Viewer disconnected. Total viewers: ${viewers.size}`);
    });
  }
});

server.listen(PORT, () => {
  console.log(`WebSocket server running on port ${PORT}`);
});