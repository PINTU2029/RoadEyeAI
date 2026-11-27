import http from "http";
import { Server as SocketIOServer } from "socket.io";
import { connectDb } from "./config/db.js";
import { env } from "./config/env.js";
import { createApp } from "./app.js";
import { initReportQueue } from "./services/reportQueue.js";
import { clearLatestMobileFrame, initStore, setLatestMobileFrame } from "./services/trafficStore.js";

initStore();

const httpServer = http.createServer();
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: env.corsOrigins,
  },
});

const app = createApp(io, env.corsOrigins);
httpServer.removeAllListeners("request");
httpServer.on("request", app);

io.on("connection", (socket) => {
  console.log(`[socket] connected: ${socket.id}`);
  socket.on("camera:frame", (payload) => {
    if (!payload?.data) return;
    const raw = payload.data;
    const buffer = Buffer.isBuffer(raw) ? raw : Buffer.from(raw);
    setLatestMobileFrame({
      buffer,
      mimeType: payload?.mimeType || "image/jpeg",
    });
  });

  socket.on("camera:stop", () => {
    clearLatestMobileFrame();
  });

  socket.on("disconnect", () => {
    console.log(`[socket] disconnected: ${socket.id}`);
  });
});

await connectDb(env.mongoUri);
await initReportQueue();

httpServer.listen(env.port, () => {
  console.log(`[server] listening on http://localhost:${env.port}`);
});
