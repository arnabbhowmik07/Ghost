import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";

const components: Components = {
  h1: ({ children }) => (
    <h1 className="t-48 max-w-[22ch] text-ink">{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className="t-32 mt-14 scroll-mt-24 text-ink">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="t-20 mt-10 text-ink">{children}</h3>
  ),
  p: ({ children }) => (
    <p className="t-16 mt-4 max-w-[58ch] font-normal leading-[1.55] text-ink/70">
      {children}
    </p>
  ),
  strong: ({ children }) => (
    <strong className="font-medium text-ink">{children}</strong>
  ),
  em: ({ children }) => <em className="italic text-ink/80">{children}</em>,
  ul: ({ children }) => (
    <ul className="mt-5 max-w-[58ch] list-disc space-y-2 border-t border-ink/15 py-5 pl-5 text-ink/70">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="mt-5 max-w-[58ch] list-decimal space-y-3 border-t border-ink/15 py-5 pl-5 text-ink/70">
      {children}
    </ol>
  ),
  li: ({ children }) => (
    <li className="t-16 font-normal leading-[1.5]">{children}</li>
  ),
  blockquote: ({ children }) => (
    <blockquote className="mt-6 max-w-[58ch] border-l-2 border-ink/25 pl-5 text-ink/75">
      {children}
    </blockquote>
  ),
  a: ({ href, children }) => {
    const to = href ?? "#";
    const external = to.startsWith("http");
    if (external) {
      return (
        <a
          href={to}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-ink/25 underline-offset-4 transition-colors hover:text-ink hover:decoration-ink/60"
        >
          {children}
        </a>
      );
    }
    return (
      <Link
        href={to}
        className="underline decoration-ink/25 underline-offset-4 transition-colors hover:text-ink hover:decoration-ink/60"
      >
        {children}
      </Link>
    );
  },
  code: ({ children }) => (
    <code className="rounded-sm bg-ink/5 px-1 py-0.5 font-mono text-[0.9em] text-ink">
      {children}
    </code>
  ),
  hr: () => <hr className="my-12 border-ink/15" />,
};

export function BlogMarkdown({ content }: { content: string }) {
  return (
    <div className="blog-prose">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
