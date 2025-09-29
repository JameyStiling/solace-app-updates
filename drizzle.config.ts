import { defineConfig } from "drizzle-kit";
import * as dotenv from "dotenv";

// Load .env file at runtime
dotenv.config({ path: ".env" });

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not defined in .env");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",   // adjust path if needed
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
  verbose: true,
  strict: true,
});
