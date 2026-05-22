import { config } from "./config/index.js";
import { mcpManager } from "./mcp/mcp-manager.js";
import { mcpHotReload } from "./mcp/mcp-hot-reload.js";
import { modelManager } from "./models/model-manager.js";
import { truncateMessages, truncateSessions } from "./core/session.js";

async function main() {
  const args = process.argv.slice(2);
  const interfaceType = args.find(a => a.startsWith("--interface="))?.split("=")[1] || "all";

  console.log("=== Sebastian Butler v0.1.0 ===");

  // Trim old data on startup
  try {
    const sessionsRemoved = await truncateSessions();
    if (sessionsRemoved > 0) console.log(`[DB] Removed ${sessionsRemoved} old sessions`);
    const messagesRemoved = await truncateMessages();
    if (messagesRemoved > 0) console.log(`[DB] Truncated ${messagesRemoved} old messages`);
  } catch (err) {
    console.error("[DB] Truncation error:", err);
  }

  await modelManager.initialize();
  await mcpManager.initialize();
  mcpHotReload.start();

  if (interfaceType === "cli" || interfaceType === "all") {
    const { startCli } = await import("./interfaces/cli.js");
    startCli();
  }

  if (interfaceType === "web" || interfaceType === "all") {
    const { startWebServer } = await import("./interfaces/web/server.js");
    await startWebServer();
  }

  if (interfaceType === "telegram" || interfaceType === "all") {
    if (config.telegramBotToken) {
      const { startTelegramBot } = await import("./interfaces/telegram/bot.js");
      startTelegramBot();
    }
  }

  if (interfaceType !== "cli" && interfaceType !== "web" && interfaceType !== "telegram" && interfaceType !== "all") {
    console.log("Unknown interface: " + interfaceType);
    console.log("Usage: npm run dev -- --interface=cli|web|telegram|all");
  }
}

main().catch(console.error);
