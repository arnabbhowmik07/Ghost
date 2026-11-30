import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogBanner } from "@/components/blog/BlogBanner";
import { BlogMarkdown } from "@/components/blog/BlogMarkdown";
import { BlogRelated } from "@/components/blog/BlogRelated";
import { Nav } from "@/components/landing/Nav";
import { BackArrow } from "@/components/landing/marks";
import { SiteFooter } from "@/components/site-footer";
import { JsonLd } from "@/components/json-ld";
import {
  getAllPostSlugs,
  getPostBySlug,
  getRelatedForSlug,
} from "@/lib/blog";
import { SITE_URL } from "@/lib/links";

type Props = { params: Promise<{ slug: string }> };

/** Only generated slugs are valid; unknown /blog/... URLs hard-404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPostSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const url = post.canonical ?? `${SITE_URL}/blog/${post.slug}`;
  const ogImage = `${SITE_URL}/blog/${post.slug}/opengraph-image`;
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: post.title,
      description: post.description,
      url,
      type: "article",
      publishedTime: post.date,
      images: [{ url: ogImage, width: 1200, height: 630, alt: post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      images: [ogImage],
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const url = post.canonical ?? `${SITE_URL}/blog/${post.slug}`;

  return (
    <div className="landing-root min-h-screen bg-cream text-ink">
      <a id="top" />
      <Nav />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "BlogPosting",
              headline: post.title,
              description: post.description,
              datePublished: post.date,
              author: {
                "@type": "Organization",
                name: post.author,
                url: SITE_URL,
              },
              mainEntityOfPage: url,
              image: `${SITE_URL}/blog/${post.slug}/opengraph-image`,
              keywords: post.tags.join(", "),
            },
            ...(post.faq?.length
              ? [
                  {
                    "@type": "FAQPage",
                    mainEntity: post.faq.map((item) => ({
                      "@type": "Question",
                      name: item.q,
                      acceptedAnswer: {
                        "@type": "Answer",
                        text: item.a,
                      },
                    })),
                  },
                ]
              : []),
          ],
        }}
      />

      <main>
        <article className="gutter overflow-x-clip pb-16 pt-28 md:pb-24 md:pt-36">
          <div className="mx-auto min-w-0 max-w-[720px]">
            <Link
              href="/blog"
              className="t-14 inline-flex items-center gap-2 text-ink/50 transition-colors hover:text-ink"
            >
              <BackArrow className="h-[12px] w-[12px]" />
              Blog
            </Link>
            <header className="mt-8 border-b border-ink/10 pb-10">
              <BlogBanner
                post={post}
                className="border border-ink/10 bg-ink/5"
              />
              <time
                dateTime={post.date}
                className="mt-8 block font-mono text-[12px] tracking-[0.04em] text-ink/45"
              >
                {post.date}
              </time>
              <p className="t-14 mt-3 text-ink/50">{post.author}</p>
            </header>
            <div className="mt-10">
              <BlogMarkdown content={post.content} />
              <BlogRelated related={getRelatedForSlug(post.slug)} />
            </div>
          </div>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
