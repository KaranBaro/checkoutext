import prisma from "../db.server";

/** Health check for the host (Render). Confirms the server and database respond. */
export const loader = async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return new Response("ok", { status: 200 });
  } catch {
    return new Response("database unavailable", { status: 503 });
  }
};
