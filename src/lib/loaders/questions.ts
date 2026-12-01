import path from "path";
import { cache } from "react";
import { CONTENT_DIR, isHiddenDraft, listDir, readMatter, req } from "./read";
import type { QuestionLink, QuickQuestion } from "./types";

const DIR = path.join(CONTENT_DIR, "questions");

/** Authored quick questions, newest first. */
export const getQuestions = cache(async (): Promise<QuickQuestion[]> => {
  const files = (await listDir(DIR, "files")).filter((f) => f.endsWith(".md"));
  const all = await Promise.all(
    files.map(async (f) => {
      const file = path.join(DIR, f);
      const parsed = await readMatter(file);
      if (!parsed || isHiddenDraft(parsed.data)) return null;
      const { data } = parsed;
      const links: QuestionLink[] = (Array.isArray(data.links) ? data.links : []).map((l: Record<string, unknown>) => ({
        type: l.type as QuestionLink["type"],
        slug: String(l.slug),
        step: l.step === undefined || l.step === null ? null : Number(l.step),
      }));
      return {
        id: req(data, "id", file),
        slug: f.replace(/\.md$/, ""),
        question: req(data, "question", file),
        hook: req(data, "hook", file),
        links,
        published: req(data, "published", file),
        draft: data.draft === true,
      } satisfies QuickQuestion;
    }),
  );
  return all
    .filter((q): q is QuickQuestion => q !== null)
    .sort((a, b) => b.published.localeCompare(a.published) || a.slug.localeCompare(b.slug));
});
