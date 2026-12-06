/**
 * Single source of truth for marketing / footer / social URLs.
 * Import from here in footer, header, landing, and stake so links never drift.
 */

export const SITE_URL = "https://ghostlabshq.xyz";

export const LINKS = {
  home: "/",
  app: "/app",
  login: "/login",
  stake: "/stake",
  team: "/team",
  blog: "/blog",
  docs: "/docs",
  litepaper: "/litepaper.pdf",
  pitchDeck: "/pitch-deck/index.html",
  brandKit: "/brand-kit/index.html",
  llms: "/llms.txt",
  llmsFull: "/llms-full.txt",
  demoVideo: "https://youtu.be/QTJv78KeQqM",
  github: "https://github.com/arnabbhowmik07/Ghost",
  x: "https://x.com/ghostlabshq",
  telegram: "https://t.me/ghostlabshq_xyz",
  discord: "https://discord.gg/XSPszRsTZY",
  linkedin: "https://www.linkedin.com/company/ghostlabshq",
  productHunt:
    "https://www.producthunt.com/products/ghost-10?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-ghost-10",
  ambassador: "/ambassador",
  /** Google Form opened by Apply on /ambassador */
  ambassadorApply: "https://forms.gle/6WNNsDzP1eyA3vhf9",
  pumpfun: "https://pump.fun/coin/iViPLHa1g7CLPUEZpVgKmWNwXpQFgwKfknzY5GYpump",
  dexscreener:
    "https://dexscreener.com/solana/EtfHb9q4gnnj2ue9RKaGBUmeQEnxSeeEZL2tRX4SZmHD",
  terms: "/terms",
  privacy: "/privacy",
  cookies: "/cookies",
  risk: "/risk",
} as const;

export type SiteLink = {
  label: string;
  href: string;
  external?: boolean;
};

/** Icon / chip row under the Ghost mark in the footer. */
export const SOCIAL_LINKS: SiteLink[] = [
  { label: "X", href: LINKS.x, external: true },
  { label: "Telegram", href: LINKS.telegram, external: true },
  { label: "Discord", href: LINKS.discord, external: true },
  { label: "GitHub", href: LINKS.github, external: true },
  { label: "LinkedIn", href: LINKS.linkedin, external: true },
];

export const FOOTER_COLUMNS: { title: string; links: SiteLink[] }[] = [
  {
    title: "Product",
    links: [
      { label: "App", href: LINKS.login },
      { label: "Stake", href: LINKS.stake },
      { label: "Buy $GHOSTLHQ", href: LINKS.pumpfun, external: true },
      { label: "Chart", href: LINKS.dexscreener, external: true },
      { label: "Team", href: LINKS.team },
      { label: "Blog", href: LINKS.blog },
      { label: "Docs", href: LINKS.docs },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Litepaper", href: LINKS.litepaper, external: true },
      { label: "Pitch deck", href: LINKS.pitchDeck, external: true },
      { label: "Brand kit", href: LINKS.brandKit, external: true },
      { label: "DexScreener", href: LINKS.dexscreener, external: true },
      { label: "llms.txt", href: LINKS.llms, external: true },
      { label: "Demo video", href: LINKS.demoVideo, external: true },
      { label: "GitHub", href: LINKS.github, external: true },
    ],
  },
  {
    title: "Community",
    links: [
      { label: "X", href: LINKS.x, external: true },
      { label: "Telegram", href: LINKS.telegram, external: true },
      { label: "Discord", href: LINKS.discord, external: true },
      { label: "LinkedIn", href: LINKS.linkedin, external: true },
      { label: "Ambassador program", href: LINKS.ambassador },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms", href: LINKS.terms },
      { label: "Privacy", href: LINKS.privacy },
      { label: "Cookies", href: LINKS.cookies },
      { label: "Risk Disclosure", href: LINKS.risk },
    ],
  },
];

export function isExternalHref(href: string): boolean {
  return (
    href.startsWith("http://") ||
    href.startsWith("https://") ||
    href.endsWith(".pdf")
  );
}
