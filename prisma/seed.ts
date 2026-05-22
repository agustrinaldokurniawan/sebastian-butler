import { config } from "dotenv";
config(); // Load .env file

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/lib/prisma-generated/client.js";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const existing = await prisma.llmModel.count();
  if (existing === 0) {
    const model = await prisma.llmModel.create({
      data: {
        name: "DeepSeek Chat",
        provider: "openai-compatible",
        baseUrl: "https://api.deepseek.com/v1",
        apiKey: "__from_env__",
        modelName: "deepseek-chat",
        enabled: true,
        isActive: true,
      },
    });
    console.log("Seeded default model:", model.name);
  } else {
    console.log("Models already exist, skipping seed.");
  }
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
