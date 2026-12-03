/**
 * Community tweets / dApps featured on Ghost.
 * Homepage shows the first 3; /ecosystem shows all.
 */

export type FeaturedDapp = {
  id: string;
  /** X status ID (digits only). */
  tweetId: string;
  /** Full status URL. */
  xPost: string;
  name: string;
  tagline: string;
  /** Optional play / live product URL. */
  href?: string;
  builderName: string;
  builderX: string;
  builderHandle: string;
  kind: string;
};

/** Pull status id from an x.com / twitter.com status URL. */
export function tweetIdFromUrl(url: string): string | null {
  const m = url.trim().match(/\/status\/(\d+)/);
  return m?.[1] ?? null;
}

export const FEATURED_DAPPS: FeaturedDapp[] = [
  {
    id: "ghost-lab-merge",
    tweetId: "2127325464436105677",
    xPost: "https://x.com/teremoshv/status/2127325464436105677",
    name: "GHOST LAB",
    tagline: "Merge ghosts. Discover the ultimate evolution.",
    href: "https://payj543.github.io/Ghost-Merge/",
    builderName: "Bill Re",
    builderX: "https://x.com/teremoshv",
    builderHandle: "@teremoshv",
    kind: "Game",
  },
];

export const FEATURED_HOME_LIMIT = 3;

export function featuredHomeDapps(): FeaturedDapp[] {
  return FEATURED_DAPPS.slice(0, FEATURED_HOME_LIMIT);
}
