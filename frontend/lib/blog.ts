import fs from "fs";
import path from "path";
import matter from "gray-matter";

const BLOG_DIR = path.join(process.cwd(), "content", "blog");

export type BlogFaq = { q: string; a: string };

export type BlogPostMeta = {
  slug: string;
  title: string;
  description: string;
  date: string;
  author: string;
  tags: string[];
  canonical?: string;
  faq?: BlogFaq[];
};

export type BlogPost = BlogPostMeta & {
  content: string;
};

function readPostFile(filename: string): BlogPost {
  const raw = fs.readFileSync(path.join(BLOG_DIR, filename), "utf8");
  const { data, content } = matter(raw);
  const slug =
    (typeof data.slug === "string" && data.slug) ||
    filename.replace(/\.mdx?$/, "");

  return {
    slug,
    title: String(data.title ?? slug),
    description: String(data.description ?? ""),
    date: String(data.date ?? ""),
    author: String(data.author ?? "Ghost Labs"),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    canonical:
      typeof data.canonical === "string" ? data.canonical : undefined,
    faq: Array.isArray(data.faq)
      ? data.faq
          .map((item: { q?: string; a?: string }) => ({
            q: String(item?.q ?? ""),
            a: String(item?.a ?? ""),
          }))
          .filter((item: BlogFaq) => item.q && item.a)
      : undefined,
    content: content.trim(),
  };
}

export function getAllPosts(): BlogPostMeta[] {
  if (!fs.existsSync(BLOG_DIR)) return [];
  return fs
    .readdirSync(BLOG_DIR)
    .filter((f) => f.endsWith(".mdx") || f.endsWith(".md"))
    .map((f) => {
      const post = readPostFile(f);
      const { content: _c, ...meta } = post;
      return meta;
    })
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getPostBySlug(slug: string): BlogPost | null {
  const file = [`${slug}.mdx`, `${slug}.md`].find((name) =>
    fs.existsSync(path.join(BLOG_DIR, name)),
  );
  if (!file) return null;
  return readPostFile(file);
}

export function getAllPostSlugs(): string[] {
  return getAllPosts().map((p) => p.slug);
}

/** Related internal guides for crawlers and readers (slug → links). */
export function getRelatedForSlug(
  slug: string,
): { href: string; label: string }[] {
  const map: Record<string, { href: string; label: string }[]> = {
    "what-is-ghost-labs": [
      { href: "/docs/how-it-works", label: "Docs: how Ghost Gas works" },
      { href: "/blog/ghost-labs-fees-explained", label: "Fees explained" },
      { href: "/blog/send-usdc-on-solana-without-sol", label: "Send USDC without SOL" },
    ],
    "ghost-labs-fees-explained": [
      { href: "/docs/fees", label: "Docs: fees" },
      { href: "/blog/pay-solana-gas-fees-in-usdc", label: "Paying gas in USDC" },
      { href: "/blog/usdc-token-account-ata-explained", label: "USDC token accounts (ATA)" },
    ],
    "send-usdc-on-solana-without-sol": [
      { href: "/docs/how-it-works", label: "Docs: how it works" },
      { href: "/blog/gasless-transactions-solana-fee-sponsorship", label: "Gasless transactions explained" },
      { href: "/blog/how-sol-funding-links-wallets", label: "Why SOL funding links wallets" },
    ],
    "pay-solana-gas-fees-in-usdc": [
      { href: "/docs/fees", label: "Docs: fees" },
      { href: "/blog/ghost-labs-fees-explained", label: "Ghost Labs fees explained" },
      { href: "/blog/pay-usdc-is-live", label: "Pay USDC is live" },
    ],
    "pay-usdc-is-live": [
      { href: "/app/pay", label: "Open Pay USDC" },
      { href: "/blog/pay-as-you-go-gas-usdc-fees-same-transaction", label: "Original PAYG design note" },
      { href: "/docs/fees", label: "Docs: fees" },
    ],
    "ghostlhq-token-launch": [
      { href: "/stake", label: "Stake desk" },
      { href: "/blog/pay-usdc-is-live", label: "Pay USDC is live" },
      { href: "/litepaper.pdf", label: "Litepaper" },
    ],
    "pay-as-you-go-gas-usdc-fees-same-transaction": [
      { href: "/blog/pay-usdc-is-live", label: "Pay USDC is live" },
      { href: "/docs/fees", label: "Docs: fees" },
      { href: "/blog/ghost-labs-fees-explained", label: "Fees explained" },
    ],
    "private-usdc-transfer-solana": [
      { href: "/docs/shield", label: "Docs: Shield" },
      { href: "/blog/how-shielded-pools-work-solana", label: "How shielded pools work" },
      { href: "/blog/withdraw-usdc-privately-without-linking-wallets", label: "Withdraw without linking wallets" },
    ],
  };

  return (
    map[slug] ?? [
      { href: "/blog/what-is-ghost-labs", label: "What is Ghost Labs?" },
      { href: "/docs/how-it-works", label: "Docs: how it works" },
      { href: "/blog/ghost-labs-fees-explained", label: "Fees explained" },
    ]
  );
}
