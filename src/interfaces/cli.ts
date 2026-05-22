import * as readline from "readline";
import { messageRouter } from "../core/message-router.js";

let currentSessionId: string | null = null;

export function startCli(): void {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: "You> ",
    terminal: true,
  });

  console.log("\n=== Sebastian Butler CLI ===");
  console.log("Type your messages below. Type /new to new chat, /exit to quit.\n");
  rl.prompt();

  rl.on("line", async (line) => {
    const input = line.trim();
    if (input === "/exit") { console.log("Goodbye!"); rl.close(); return; }
    if (input === "/new") {
      const s = await messageRouter.newSession("cli", "local");
      currentSessionId = s.sessionId;
      console.log("\nNew chat session started.\n");
      rl.prompt();
      return;
    }
    if (!input) { rl.prompt(); return; }
    // Auto-create session on first message
    if (!currentSessionId) {
      const s = await messageRouter.newSession("cli", "local");
      currentSessionId = s.sessionId;
      console.log("Chat session started.\n");
    }
    const response = await messageRouter.routeMessage("cli", "local", input, currentSessionId);
    console.log("\nSebastian> " + response);
    rl.prompt();
  });

  rl.on("close", () => process.exit(0));
}
