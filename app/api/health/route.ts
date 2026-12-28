// GET /api/health: 200 when the app is up and can reach its database, 503
// when it can't. The deploy jobs load it after every deploy (vercel deploy
// --verify-path), so a bad DATABASE_URL fails the deploy instead of
// surfacing later as a broken sign-in. Public: it says only "ok" or
// "error".
import { connection } from "next/server";
import { databaseIsReachable } from "@/server/health/queries";

export async function GET() {
  // Check on every request, never at build time. The database query
  // already keeps this route dynamic (the build lists it as ƒ); this says
  // so explicitly, so it stays true if the check ever changes.
  await connection();

  const healthy = await databaseIsReachable();

  return Response.json(
    { status: healthy ? "ok" : "error" },
    {
      status: healthy ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
