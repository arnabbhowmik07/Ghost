import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/landing/Nav";
import { SiteFooter } from "@/components/site-footer";
import { getAllPosts } from "@/lib/blog";
import { categoryForPost } from "@/lib/blog-banner";
import { SITE_URL } from "@/lib/links";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Guides from Ghost Labs on Solana privacy, prepaid gas, and USDC transfers.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "Blog - Ghost Labs",
    description:
      "Guides from Ghost Labs on Solana privacy, prepaid gas, and USDC transfers.",
    url: `${SITE_URL}/blog`,
  },
};

export default function BlogIndexPage() {
  const posts = getAllPosts();

  return (
    <div className="landing-root min-h-screen bg-cream text-ink">
      <a id="top" />
      <Nav />

      <main>
        <header className="gutter border-b border-ink/10 bg-paper pb-12 pt-28 md:pb-14 md:pt-36">
          <p className="tag">Writing</p>
          <h1 className="t-56 mt-4">Blog</h1>
          <p className="t-16 mt-4 max-w-[40ch] font-normal leading-[1.45] text-ink/60">
            Practical notes on private USDC, prepaid gas, and how Ghost works on
            Solana.
          </p>
        </header>

        <section className="gutter py-12 md:py-16">
          {posts.length === 0 ? (
            <p className="t-16 text-ink/55">No posts yet.</p>
          ) : (
            <ul className="mx-auto max-w-[720px] space-y-10">
              {posts.map((post) => {
                const category = categoryForPost(post);
                return (
                  <li key={post.slug}>
                    <Link href={`/blog/${post.slug}`} className="group block">
                      <div className="overflow-hidden border border-ink/10 bg-ink/5 transition-opacity group-hover:opacity-90">
                        {/* eslint-disable-next-line @next/next/no-img-element -- dynamic OG route */}
                        <img
                          src={`/blog/${post.slug}/opengraph-image`}
                          alt=""
                          width={1200}
                          height={630}
                          className="block h-auto w-full"
                        />
                      </div>
                      <div className="mt-4 flex items-center gap-3">
                        <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink/45">
                          {category}
                        </span>
                        <time
                          dateTime={post.date}
                          className="font-mono text-[12px] tracking-[0.04em] text-ink/45"
                        >
                          {post.date}
                        </time>
                      </div>
                      <h2 className="t-28 mt-2 transition-opacity group-hover:opacity-70">
                        {post.title}
                      </h2>
                      <p className="t-16 mt-2 max-w-[52ch] font-normal leading-[1.5] text-ink/60">
                        {post.description}
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
