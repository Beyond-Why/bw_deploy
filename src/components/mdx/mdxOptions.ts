import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import rehypeKatex from "rehype-katex";
import type { MDXRemoteProps } from "next-mdx-remote/rsc";

/**
 * Shared MDX compile options — pass as the `options` prop to every
 * `<MDXRemote>` call so $inline$ and $$block$$ LaTeX and GitHub-flavoured
 * markdown (tables, strikethrough, autolinks) render consistently across
 * insight cards, deep dives, and builder log entries.
 */
export const mdxOptions: MDXRemoteProps["options"] = {
  mdxOptions: {
    remarkPlugins: [remarkMath, remarkGfm],
    rehypePlugins: [rehypeKatex],
  },
};

/**
 * Exploration stories: same plugins, but JS expressions in attributes are
 * allowed so <TrailStep n={4} /> and <Episode n={1}> receive their numbers
 * (next-mdx-remote strips them by default). blockDangerousJS stays on, and
 * the source is the repo's own MDX, never user input.
 */
export const storyMdxOptions: MDXRemoteProps["options"] = {
  ...mdxOptions,
  blockJS: false,
};
