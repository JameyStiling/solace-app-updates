import db from "../../../db";
import { advocates } from "../../../db/schema";
import { advocateData } from "../../../db/seed/advocates";

export async function POST() {
  //  Guard seeding when DB isn’t configured.
  if (!process.env.DATABASE_URL) {
    return Response.json(
      { error: "DATABASE_URL is not set. Configure a database to seed." },
      { status: 500 }
    );
  }
  const records = await db.insert(advocates).values(advocateData).returning();
  return Response.json({ advocates: records });
}
