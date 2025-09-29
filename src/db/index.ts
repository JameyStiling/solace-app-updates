import { drizzle, PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";

let instance: PostgresJsDatabase | null = null;

if (process.env.DATABASE_URL) {
  const queryClient = postgres(process.env.DATABASE_URL);
  instance = drizzle(queryClient);
}

// Always export a consistent type for TypeScript.
export default (instance as unknown) as PostgresJsDatabase;
