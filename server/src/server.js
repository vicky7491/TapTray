import { createServer } from "node:http";
import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { attachSocketServer } from "./config/socket.js";

let server;

try {
  await connectDatabase();
  const httpServer = createServer(app);
  attachSocketServer(httpServer);
  server = httpServer.listen(env.PORT, () => console.info(`TapTray API listening on port ${env.PORT}`));
} catch (error) {
  console.error("Server startup failed:", error.message);
  process.exit(1);
}

async function shutdown(signal) {
  console.info(`${signal} received; closing server`);
  if (server) server.close(async () => {
    const mongoose = await import("mongoose");
    await mongoose.default.disconnect();
    process.exit(0);
  });
  else process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
