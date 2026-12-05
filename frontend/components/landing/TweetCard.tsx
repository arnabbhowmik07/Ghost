import { getTweet } from "react-tweet/api";
import type { FeaturedDapp } from "@/lib/featured-dapps";

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(n);
}

function SquareSkeleton() {
  return (
    <div className="aspect-square w-full animate-pulse border border-ink/10 bg-sand/60" />
  );
}

/**
 * Equal square preview: media cover-cropped, likes/replies, links to the X post.
 */
export async function TweetCard({ dapp }: { dapp: FeaturedDapp }) {
  let tweet: Awaited<ReturnType<typeof getTweet>>;
  try {
    tweet = await getTweet(dapp.tweetId);
  } catch {
    tweet = undefined;
  }

  if (!tweet) {
    return (
      <a
        href={dapp.xPost}
        target="_blank"
        rel="noopener noreferrer"
        className="group relative block aspect-square w-full overflow-hidden border border-ink/15 bg-night text-cream"
      >
        <div className="flex h-full flex-col justify-between p-4 md:p-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-cream/45">
            {dapp.kind}
          </p>
          <div>
            <p className="t-20 text-cream">{dapp.name}</p>
            <p className="mt-2 line-clamp-3 text-[13px] leading-snug text-cream/65">
              {dapp.tagline}
            </p>
            <p className="mt-3 text-[12px] text-cream/45">{dapp.builderHandle}</p>
          </div>
        </div>
      </a>
    );
  }

  const mediaUrl =
    tweet.video?.poster ||
    tweet.photos?.[0]?.url ||
    null;
  const likes = tweet.favorite_count ?? 0;
  const replies = tweet.conversation_count ?? 0;
  const handle = `@${tweet.user.screen_name}`;

  return (
    <a
      href={dapp.xPost}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative block aspect-square w-full overflow-hidden border border-ink/15 bg-night"
    >
      {mediaUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote X CDN URLs
        <img
          src={mediaUrl}
          alt=""
          className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-ink to-night" />
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-night/90 via-night/25 to-night/10" />

      <div className="relative flex h-full flex-col justify-between p-3 md:p-4">
        <div className="flex items-start justify-between gap-2">
          <span className="bg-ink/70 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-cream/80">
            {dapp.kind}
          </span>
          {tweet.video ? (
            <span className="bg-ink/70 px-2 py-1 text-[10px] tracking-wide text-cream/80">
              Video
            </span>
          ) : null}
        </div>

        <div>
          <p className="line-clamp-2 text-[15px] font-medium leading-snug tracking-[-0.02em] text-cream md:text-[17px]">
            {dapp.name}
          </p>
          <p className="mt-1 truncate text-[12px] text-cream/55">{handle}</p>
          <div className="mt-3 flex items-center gap-4 font-mono text-[11px] tabular-nums text-cream/70">
            <span aria-label={`${likes} likes`}>{formatCount(likes)} likes</span>
            <span aria-label={`${replies} replies`}>
              {formatCount(replies)} replies
            </span>
          </div>
        </div>
      </div>
    </a>
  );
}

export { SquareSkeleton as TweetCardSkeleton };
