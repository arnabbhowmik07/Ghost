import { NextResponse } from "next/server";
import { getTweet } from "react-tweet/api";

export const runtime = "edge";

/** Cached tweet fetch for react-tweet (avoids rate limits on shared IPs). */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid tweet id" }, { status: 400 });
  }
  try {
    const tweet = await getTweet(id);
    if (!tweet) {
      return NextResponse.json({ error: "Tweet not found" }, { status: 404 });
    }
    return NextResponse.json(tweet, {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
      },
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to fetch tweet" },
      { status: 502 },
    );
  }
}
