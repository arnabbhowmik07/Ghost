import { Suspense } from "react";
import { Tweet } from "react-tweet";
import type { FeaturedDapp } from "@/lib/featured-dapps";

function TweetSkeleton() {
  return (
    <div className="min-h-[220px] animate-pulse border border-ink/10 bg-paper p-4">
      <div className="flex gap-3">
        <div className="size-10 shrink-0 rounded-full bg-ink/10" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-1/3 bg-ink/10" />
          <div className="h-3 w-1/4 bg-ink/10" />
          <div className="mt-4 h-3 w-full bg-ink/10" />
          <div className="h-3 w-5/6 bg-ink/10" />
          <div className="mt-4 aspect-video w-full bg-ink/10" />
        </div>
      </div>
    </div>
  );
}

/** Real X tweet embed (media, likes, replies) via react-tweet. */
export function TweetCard({ dapp }: { dapp: FeaturedDapp }) {
  return (
    <div data-theme="light" className="featured-tweet min-w-0">
      <Suspense fallback={<TweetSkeleton />}>
        <Tweet id={dapp.tweetId} />
      </Suspense>
      {dapp.href ? (
        <p className="mt-2 text-[13px] text-ink/55">
          <a
            href={dapp.href}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-ink/25 underline-offset-4 hover:decoration-ink/60"
          >
            Play {dapp.name}
          </a>
          <span className="text-ink/35"> · {dapp.kind}</span>
        </p>
      ) : null}
    </div>
  );
}
