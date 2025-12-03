const WebSocket = require("ws");
const http = require("http");

const PORT = process.env.PORT || 3000;

const server = http.createServer();
const wss = new WebSocket.Server({ server, path: "/ws" });

let streamer = null;
const viewers = new Set();

wss.on("connection", (ws) => {
  console.log("Client connected");

  ws.on("message", (raw) => {
    const data = JSON.parse(raw);

    switch (data.type) {
      case "streamer-join":
        streamer = ws;
        console.log("Streamer joined");
        break;

      case "viewer-join":
        viewers.add(ws);
        console.log("Viewer joined");
        if (streamer)
          streamer.send(JSON.stringify({ type: "viewer-ready" }));
        break;

      case "offer":
        viewers.forEach(viewer =>
          viewer.send(JSON.stringify({ type: "offer", offer: data.offer }))
        );
        break;

      case "answer":
        if (streamer)
          streamer.send(JSON.stringify({ type: "answer", answer: data.answer }));
        break;

      case "ice-candidate":
        if (ws === streamer) {
          viewers.forEach(viewer =>
            viewer.send(JSON.stringify({ type: "ice-candidate", candidate: data.candidate }))
          );
        } else if (streamer) {
          streamer.send(JSON.stringify({ type: "ice-candidate", candidate: data.candidate }));
        }
        break;
    }
  });

  ws.on("close", () => {
    if (ws === streamer) {
      console.log("Streamer disconnected");
      streamer = null;
    } else {
      viewers.delete(ws);
      console.log(`Viewer disconnected. Total: ${viewers.size}`);
    }
  });
});

server.listen(PORT, () =>
  console.log(`Signaling server running on PORT ${PORT} (path /ws)`)
);
