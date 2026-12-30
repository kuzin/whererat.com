import { NextResponse } from "next/server";
import versions from "../../../../versions.json";

export const dynamic = "force-static";

export function GET() {
  return NextResponse.json({ web: versions.web });
}
