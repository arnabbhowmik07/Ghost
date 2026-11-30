import type { BlogPostMeta } from "@/lib/blog";

/** Pitch-deck palette variants for post banners / OG images. */
export type BlogBannerTheme = {
  id: string;
  bg: string;
  fg: string;
  muted: string;
  eye: string;
  mark: string;
};

export const BLOG_BANNER_THEMES: BlogBannerTheme[] = [
  {
    id: "paper",
    bg: "#fffce0",
    fg: "#252324",
    muted: "rgba(37,35,36,0.55)",
    eye: "#fffce0",
    mark: "#252324",
  },
  {
    id: "cream",
    bg: "#fefbf6",
    fg: "#252324",
    muted: "rgba(37,35,36,0.55)",
    eye: "#fefbf6",
    mark: "#252324",
  },
  {
    id: "sand",
    bg: "#ede8e4",
    fg: "#252324",
    muted: "rgba(37,35,36,0.55)",
    eye: "#ede8e4",
    mark: "#252324",
  },
  {
    id: "sun",
    bg: "#ffec88",
    fg: "#252324",
    muted: "rgba(37,35,36,0.55)",
    eye: "#ffec88",
    mark: "#252324",
  },
  {
    id: "night",
    bg: "#252324",
    fg: "#fefbf6",
    muted: "rgba(254,251,246,0.55)",
    eye: "#252324",
    mark: "#fefbf6",
  },
  {
    id: "coal",
    bg: "#1a1a1a",
    fg: "#fefbf6",
    muted: "rgba(254,251,246,0.55)",
    eye: "#1a1a1a",
    mark: "#fefbf6",
  },
  {
    id: "gold",
    bg: "#b9a46a",
    fg: "#252324",
    muted: "rgba(37,35,36,0.55)",
    eye: "#b9a46a",
    mark: "#252324",
  },
];

export type BlogBannerCategory =
  | "Ghost Gas"
  | "Ghost Shield"
  | "Developers"
  | "Compare"
  | "Ghost Labs";

export function hashSlug(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i++) {
    h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function themeForSlug(slug: string): BlogBannerTheme {
  return BLOG_BANNER_THEMES[hashSlug(slug) % BLOG_BANNER_THEMES.length];
}

export function categoryForPost(
  post: Pick<BlogPostMeta, "tags">,
): BlogBannerCategory {
  const tags = new Set(post.tags.map((t) => t.toLowerCase()));
  const hasShield =
    tags.has("ghost-shield") ||
    tags.has("shielded-pool") ||
    tags.has("zero-knowledge");
  const hasGas =
    tags.has("ghost-gas") ||
    tags.has("gasless") ||
    tags.has("gas-fees") ||
    tags.has("fee-sponsorship") ||
    tags.has("kora");

  if (hasShield && hasGas) return "Ghost Labs";
  if (hasShield) return "Ghost Shield";
  if (hasGas) return "Ghost Gas";
  if (tags.has("developers") || tags.has("relayer-api") || tags.has("roadmap")) {
    return "Developers";
  }
  if (tags.has("comparison")) return "Compare";
  if (tags.has("privacy") || tags.has("tornado-cash")) return "Ghost Shield";
  return "Ghost Labs";
}

export function taglineForCategory(category: BlogBannerCategory): string {
  switch (category) {
    case "Ghost Gas":
      return "Ghost · prepaid gas for Solana";
    case "Ghost Shield":
      return "Ghost · private USDC on Solana";
    case "Developers":
      return "Ghost · build with gas notes";
    case "Compare":
      return "Ghost · privacy suite for Solana";
    default:
      return "Ghost · privacy suite for Solana";
  }
}
