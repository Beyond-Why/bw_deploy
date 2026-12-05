import { isEngagementType } from "@/lib/contentTypes";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/getUser";
import {
  getBookmarkState,
  toggleBookmark,
  type BookmarkMetadata,
} from "@/lib/bookmarks";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const contentId = searchParams.get("contentId");
  const contentType = searchParams.get("contentType");

  if (!contentId || !contentType) {
    return NextResponse.json(
      { error: "contentId and contentType are required" },
      { status: 400 }
    );
  }

  const user = await getCurrentUser();
  const state = await getBookmarkState(user?.id ?? null, contentId, contentType);
  return NextResponse.json(state);
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const contentId = body?.contentId;
  const contentType = body?.contentType;
  const metadata = body?.metadata;

  if (typeof contentId !== "string" || !contentId || !isEngagementType(contentType)) {
    return NextResponse.json(
      { error: "contentId and contentType are required" },
      { status: 400 }
    );
  }

  if (
    !metadata ||
    typeof metadata.contentTitle !== "string" ||
    typeof metadata.contentUrl !== "string"
  ) {
    return NextResponse.json(
      { error: "metadata.contentTitle and metadata.contentUrl are required" },
      { status: 400 }
    );
  }

  const bookmarkMetadata: BookmarkMetadata = {
    contentTitle: metadata.contentTitle,
    contentUrl: metadata.contentUrl,
    seriesTitle: typeof metadata.seriesTitle === "string" ? metadata.seriesTitle : null,
    seriesSlug: typeof metadata.seriesSlug === "string" ? metadata.seriesSlug : null,
    episodeNumber: typeof metadata.episodeNumber === "number" ? metadata.episodeNumber : null,
    thumbnailUrl: typeof metadata.thumbnailUrl === "string" ? metadata.thumbnailUrl : null,
    contentCategory: typeof metadata.contentCategory === "string" ? metadata.contentCategory : null,
  };

  const state = await toggleBookmark(user.id, contentId, contentType, bookmarkMetadata);
  return NextResponse.json(state);
}
