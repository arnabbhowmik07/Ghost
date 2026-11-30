import type { BlogPostMeta } from "@/lib/blog";

type Props = {
  post: Pick<BlogPostMeta, "slug" | "title">;
  className?: string;
};

/**
 * Renders the same PNG as the Open Graph / Twitter card so the on-page
 * banner always matches what social validators show.
 */
export function BlogBanner({ post, className = "" }: Props) {
  return (
    <figure className={`w-full overflow-hidden ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- dynamic OG route, not a static public asset */}
      <img
        src={`/blog/${post.slug}/opengraph-image`}
        alt={post.title}
        width={1200}
        height={630}
        className="block h-auto w-full"
      />
    </figure>
  );
}
