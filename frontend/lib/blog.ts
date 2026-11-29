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
