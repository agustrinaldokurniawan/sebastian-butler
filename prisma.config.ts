import { defineConfig } from "prisma/config";
import { config } from "dotenv";

config(); // Load .env file

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: process.env.DIRECT_URL,
  },
});
