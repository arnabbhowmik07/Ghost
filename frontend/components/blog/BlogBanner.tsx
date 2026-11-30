import {
  categoryForPost,
  taglineForCategory,
  themeForSlug,
} from "@/lib/blog-banner";
import type { BlogPostMeta } from "@/lib/blog";

type Props = {
  post: Pick<BlogPostMeta, "slug" | "title" | "description" | "tags">;
  className?: string;
};

export function BlogBanner({ post, className = "" }: Props) {
  const theme = themeForSlug(post.slug);
  const category = categoryForPost(post);
  const tagline = taglineForCategory(category);

  return (
    <figure
      className={`relative aspect-[1200/630] w-full overflow-hidden ${className}`}
      style={{ background: theme.bg, color: theme.fg }}
      aria-label={`${post.title} banner`}
    >
      <div className="absolute inset-0 flex flex-col justify-between p-6 sm:p-8 md:p-10 lg:p-12">
        <div className="flex flex-col gap-5 sm:gap-7 md:gap-9">
          <div className="flex items-center gap-[0.55em]">
            <svg
              viewBox="0 0 19 20"
              className="h-[1.15em] w-auto shrink-0 text-[17px] sm:text-[19px]"
              aria-hidden
            >
              <path
                d="M2 9a7.5 7.5 0 0115 0v10.5l-2.5-2.2-2.5 2.2-2.5-2.2-2.5 2.2L4.5 17.3 2 19.5z"
                fill={theme.mark}
              />
              <rect
                x="6"
                y="7.5"
                width="2.4"
                height="4"
                rx="1.2"
                fill={theme.eye}
              />
              <rect
                x="10.6"
                y="7.5"
                width="2.4"
                height="4"
                rx="1.2"
                fill={theme.eye}
              />
            </svg>
            <span className="text-[15px] font-semibold tracking-[-0.01em] sm:text-[17px]">
              Ghost Labs
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span
              className="h-[7px] w-[7px] shrink-0"
              style={{ background: theme.fg }}
              aria-hidden
            />
            <span className="text-[12px] font-medium tracking-[-0.01em] sm:text-[13px]">
              {category}
            </span>
          </div>

          <div className="max-w-[20ch] sm:max-w-[24ch]">
            <h2 className="text-[28px] font-medium leading-[1.08] tracking-[-0.03em] sm:text-[36px] md:text-[44px] lg:text-[50px]">
              {post.title}
            </h2>
            <p
              className="mt-3 line-clamp-3 max-w-[42ch] text-[13px] font-normal leading-[1.35] sm:mt-4 sm:text-[15px] md:text-[16px]"
              style={{ color: theme.muted }}
            >
              {post.description}
            </p>
          </div>
        </div>

        <div className="flex items-end justify-between gap-4 pt-6">
          <p className="text-[11px] font-medium tracking-[-0.01em] sm:text-[12px]">
            {tagline}
          </p>
          <p
            className="shrink-0 text-[11px] font-medium tracking-[-0.01em] sm:text-[12px]"
            style={{ color: theme.muted }}
          >
            ghostlabshq.xyz
          </p>
        </div>
      </div>
    </figure>
  );
}
