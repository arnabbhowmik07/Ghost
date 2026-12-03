/**
 * Community dApps / games built around Ghost — homepage Featured section.
 * Append entries here; no layout change needed.
 */

export type FeaturedDapp = {
  id: string;
  name: string;
  tagline: string;
  href: string;
  xPost?: string;
  builderName: string;
  builderX: string;
  builderHandle: string;
  kind: string;
};

export const FEATURED_DAPPS: FeaturedDapp[] = [
  {
    id: "ghost-lab-merge",
    name: "GHOST LAB",
    tagline: "Merge ghosts. Discover the ultimate evolution.",
    href: "https://payj543.github.io/Ghost-Merge/",
    xPost: "https://x.com/teremoshv/status/2127325464436105677",
    builderName: "Bill Re",
    builderX: "https://x.com/teremoshv",
    builderHandle: "@teremoshv",
    kind: "Game",
  },
];
