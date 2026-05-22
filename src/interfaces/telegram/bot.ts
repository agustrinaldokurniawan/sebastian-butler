import { Telegraf } from "telegraf";
import { config } from "../../config/index.js";
import { messageRouter } from "../../core/message-router.js";

let bot: Telegraf | null = null;

export function startTelegramBot(): void {
  if (!config.telegramBotToken) {
    console.log("[Telegram] No bot token configured, skipping");
    return;
  }

  bot = new Telegraf(config.telegramBotToken);

  bot.start((ctx) => {
    ctx.reply("Hello! I am Sebastian Butler, your AI butler. How can I help you today?");
  });

  bot.help((ctx) => {
    ctx.reply(
      "I am Sebastian Butler, your AI butler.\n\n" +
      "Commands:\n" +
      "/start - Start the bot\n" +
      "/help - Show this help\n" +
      "/clear - Start a new conversation\n" +
      "/new - Start a new chat session\n" +
      "\nJust send me any message and I'll help you!"
    );
  });

  bot.command("clear", async (ctx) => {
    const userId = "tg:" + ctx.from.id;
    const { sessionId } = await messageRouter.newSession("telegram", userId);
    ctx.reply("Conversation history cleared. New session started.");
  });

  bot.on("text", async (ctx) => {
    try {
      const userId = "tg:" + ctx.from.id;
      const response = await messageRouter.routeMessage("telegram", userId, ctx.message.text);
      ctx.reply(response);
    } catch (err) {
      ctx.reply("Sorry, I encountered an error: " + String(err));
    }
  });

  bot.on("sticker", (ctx) => ctx.reply("Nice sticker!"));
  bot.on("photo", (ctx) => ctx.reply("I see you sent a photo, but I can't view it yet."));

  bot.launch().then(() => {
    console.log("[Telegram] Bot started");
  }).catch((err) => {
    console.error("[Telegram] Failed to start:", err);
  });
}

export function stopTelegramBot(): void {
  if (bot) {
    bot.stop();
    bot = null;
  }
}
