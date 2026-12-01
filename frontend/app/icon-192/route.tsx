import { ghostIconResponse } from "@/lib/pwa-icon";

export const runtime = "nodejs";

export function GET() {
  return ghostIconResponse(192);
}
