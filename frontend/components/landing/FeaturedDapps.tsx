import { Reveal } from "@/components/landing/Reveal";
import { TurnArrow } from "@/components/landing/marks";
import { FEATURED_DAPPS } from "@/lib/featured-dapps";

export function FeaturedDapps() {
  if (FEATURED_DAPPS.length === 0) return null;

  return (
    <section id="ecosystem" className="gutter scroll-mt-24 border-t border-ink/10 bg-cream py-[110px]">
      <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] md:gap-16">
        <div>
          <div className="md:sticky md:top-[120px]">
            <span className="tag">Ecosystem</span>
            <Reveal>
              <h2 className="t-48 mt-8">Built on Ghost</h2>
              <p className="t-16 mt-6 max-w-[380px] font-normal leading-[1.5] text-ink/70">
                Community games and tools people shipped around Ghost Gas — free to play, built in
                the open.
              </p>
            </Reveal>
          </div>
        </div>

        <ul className="border-t border-ink/15">
          {FEATURED_DAPPS.map((dapp, i) => (
            <li key={dapp.id}>
              <Reveal delay={i * 80}>
                <article className="grid gap-4 border-b border-ink/15 py-8 md:grid-cols-[88px_1fr_auto] md:items-start md:gap-8">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/45">
                    {dapp.kind}
                  </span>
                  <div className="min-w-0">
                    <h3 className="t-28">{dapp.name}</h3>
                    <p className="t-16 mt-2 max-w-[42ch] font-normal leading-[1.5] text-ink/65">
                      {dapp.tagline}
                    </p>
                    <p className="t-14 mt-4 font-normal text-ink/50">
                      by{" "}
                      <a
                        href={dapp.builderX}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-ink underline decoration-ink/25 underline-offset-4 hover:decoration-ink/60"
                      >
                        {dapp.builderHandle}
                      </a>
                      <span className="text-ink/35"> · {dapp.builderName}</span>
                      {dapp.xPost ? (
                        <>
                          {" · "}
                          <a
                            href={dapp.xPost}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline decoration-ink/25 underline-offset-4 hover:decoration-ink/60"
                          >
                            announcement
                          </a>
                        </>
                      ) : null}
                    </p>
                  </div>
                  <a
                    href={dapp.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex w-fit items-center gap-[10px] self-start bg-ink px-[18px] py-[13px] text-[16px] leading-none tracking-[-0.01em] text-cream md:mt-1"
                  >
                    Play
                    <TurnArrow className="h-[14px] w-[14px] transition-transform group-hover:translate-x-[3px]" />
                  </a>
                </article>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
