import { ImageResponse } from "next/og";
import { getAllPostSlugs, getPostBySlug } from "@/lib/blog";
import {
  categoryForPost,
  taglineForCategory,
  themeForSlug,
} from "@/lib/blog-banner";

export const runtime = "nodejs";
export const alt = "Ghost Labs blog";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return getAllPostSlugs().map((slug) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

export default async function BlogOpengraphImage({ params }: Props) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  const title = post?.title ?? "Ghost Labs";
  const description =
    post?.description ?? "Private USDC and prepaid gas on Solana.";
  const tags = post?.tags ?? ["ghost-labs"];
  const theme = themeForSlug(slug);
  const category = categoryForPost({ tags });
  const tagline = taglineForCategory(category);

  const titleSize =
    title.length > 72 ? 52 : title.length > 48 ? 58 : title.length > 32 ? 64 : 72;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: theme.bg,
          color: theme.fg,
          padding: "64px 72px",
          fontFamily:
            'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              marginBottom: 36,
            }}
          >
            <svg width="42" height="44" viewBox="0 0 19 20" fill="none">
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
            <div
              style={{
                fontSize: 28,
                fontWeight: 600,
                letterSpacing: "-0.02em",
              }}
            >
              Ghost Labs
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 28,
            }}
          >
            <div
              style={{
                width: 8,
                height: 8,
                background: theme.fg,
              }}
            />
            <div
              style={{
                fontSize: 22,
                fontWeight: 500,
                letterSpacing: "-0.01em",
              }}
            >
              {category}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              maxWidth: 920,
            }}
          >
            <div
              style={{
                fontSize: titleSize,
                fontWeight: 500,
                lineHeight: 1.05,
                letterSpacing: "-0.035em",
              }}
            >
              {title}
            </div>
            <div
              style={{
                marginTop: 22,
                fontSize: 26,
                fontWeight: 400,
                lineHeight: 1.35,
                color: theme.muted,
                maxWidth: 780,
              }}
            >
              {description.length > 160
                ? `${description.slice(0, 157)}…`
                : description}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            width: "100%",
          }}
        >
          <div
            style={{
              fontSize: 20,
              fontWeight: 500,
              letterSpacing: "-0.01em",
            }}
          >
            {tagline}
          </div>
          <div
            style={{
              fontSize: 20,
              fontWeight: 500,
              letterSpacing: "-0.01em",
              color: theme.muted,
            }}
          >
            ghostlabshq.xyz
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
