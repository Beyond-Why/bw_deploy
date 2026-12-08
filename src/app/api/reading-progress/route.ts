import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/getUser";
import { isEngagementType } from "@/lib/contentTypes";
import { saveReadingProgress } from "@/lib/readingProgress";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const contentId = body?.contentId;
  const contentType = body?.contentType;
  const scrollPercent = body?.scrollPercent;

  if (
    typeof contentId !== "string" ||
    !contentId ||
    !isEngagementType(contentType) ||
    typeof scrollPercent !== "number" ||
    Number.isNaN(scrollPercent)
  ) {
    return NextResponse.json(
      { error: "contentId, contentType, and scrollPercent are required" },
      { status: 400 }
    );
  }

  await saveReadingProgress({
    userId: user.id,
    contentId,
    contentType,
    seriesId: typeof body?.seriesId === "string" ? body.seriesId : null,
    scrollPercent,
    completed: body?.completed === true,
  });

  return NextResponse.json({ success: true });
}
