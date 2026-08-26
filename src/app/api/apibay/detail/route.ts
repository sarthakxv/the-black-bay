import { details } from "@/lib/apibay";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const id = Number.parseInt(new URL(request.url).searchParams.get("id") ?? "", 10);
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ error: "invalid id" }, { status: 400 });
  }

  try {
    return Response.json(await details(id));
  } catch (error) {
    console.error("[apibay/detail]", error);
    return Response.json({ error: "upstream unavailable" }, { status: 502 });
  }
}
