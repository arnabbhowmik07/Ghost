import type { ReactNode } from "react";

const CREAM = "#fefbf6";
const SUN = "#ffec88";
const INK = "#252324";
const MONO = "var(--font-geist-mono), ui-monospace, monospace";
const SUN_SOFT = "rgba(255,236,136,0.1)";
const CREAM_SOFT = "rgba(254,251,246,0.06)";
const STROKE = "rgba(254,251,246,0.4)";
const MUTED = "rgba(254,251,246,0.45)";

function DiagramCard({
  fig,
  title,
  meta,
  children,
  ariaLabel,
  aspect = "16/9",
}: {
  fig: string;
  title: string;
  meta: [string, string][];
  children: ReactNode;
  ariaLabel: string;
  aspect?: "16/9" | "4/3" | "3/2";
}) {
  const aspectClass =
    aspect === "4/3"
      ? "aspect-[4/3]"
      : aspect === "3/2"
        ? "aspect-[3/2]"
        : "aspect-[16/9]";

  return (
    <figure className="my-10 max-w-full overflow-hidden border border-ink/15 bg-night text-cream">
      <figcaption className="flex items-center justify-between gap-3 border-b border-cream/10 px-4 py-3 font-mono text-[10px] uppercase tracking-[0.08em] text-cream/55">
        <span className="flex items-center gap-2">
          <span className="h-[6px] w-[6px] shrink-0 bg-sun" />
          {fig}
        </span>
        <span className="truncate">{title}</span>
      </figcaption>
      <div
        className={`relative ${aspectClass} w-full overflow-hidden`}
        role="img"
        aria-label={ariaLabel}
      >
        {children}
      </div>
      <dl className="grid grid-cols-3 border-t border-cream/10 font-mono text-[10px] uppercase tracking-[0.06em]">
        {meta.map(([k, v]) => (
          <div
            key={k}
            className="min-w-0 border-l border-cream/10 px-2 py-3 first:border-0 sm:px-4"
          >
            <dt className="truncate text-cream/40">{k}</dt>
            <dd className="mt-1 break-words text-cream/85">{v}</dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}

function Label({
  x,
  y,
  children,
  size = 10,
  anchor = "middle",
  fill = CREAM,
  opacity = 1,
  weight = 400,
}: {
  x: number;
  y: number;
  children: string;
  size?: number;
  anchor?: "start" | "middle" | "end";
  fill?: string;
  opacity?: number;
  weight?: number;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontSize={size}
      fontFamily={MONO}
      letterSpacing="0.04em"
      fill={fill}
      fillOpacity={opacity}
      fontWeight={weight}
    >
      {children}
    </text>
  );
}

function Box({
  x,
  y,
  w,
  h,
  label,
  sub,
  fill = "none",
  stroke = STROKE,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  sub?: string;
  fill?: string;
  stroke?: string;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        fill={fill}
        stroke={stroke}
        strokeWidth={1}
      />
      <Label
        x={x + w / 2}
        y={sub ? y + h / 2 - 4 : y + h / 2 + 4}
        size={11}
      >
        {label}
      </Label>
      {sub ? (
        <Label x={x + w / 2} y={y + h / 2 + 12} size={9} opacity={0.5}>
          {sub}
        </Label>
      ) : null}
    </g>
  );
}

function Pill({
  x,
  y,
  w,
  h,
  label,
  fill = SUN_SOFT,
  stroke = SUN,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  fill?: string;
  stroke?: string;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={2}
        fill={fill}
        stroke={stroke}
        strokeWidth={1}
        strokeOpacity={0.7}
      />
      <Label x={x + w / 2} y={y + h / 2 + 3.5} size={9} fill={SUN}>
        {label}
      </Label>
    </g>
  );
}

function ArrowDefs({ id }: { id: string }) {
  return (
    <defs>
      <marker
        id={id}
        markerWidth="6"
        markerHeight="6"
        refX="5"
        refY="3"
        orient="auto"
      >
        <path d="M0 0 L6 3 L0 6 Z" fill={SUN} />
      </marker>
    </defs>
  );
}

function Arrow({
  x1,
  y1,
  x2,
  y2,
  label,
  markerId,
  dashed,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label?: string;
  markerId: string;
  dashed?: boolean;
}) {
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;
  return (
    <g>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={SUN}
        strokeWidth={1.2}
        strokeDasharray={dashed ? "4 4" : undefined}
        markerEnd={`url(#${markerId})`}
      />
      {label ? (
        <Label x={midX} y={midY - 8} size={9} fill={SUN}>
          {label}
        </Label>
      ) : null}
    </g>
  );
}

function Footnote({ text, y = 330 }: { text: string; y?: number }) {
  return (
    <Label x={320} y={y} size={10} opacity={0.45}>
      {text}
    </Label>
  );
}

function GridBackdrop() {
  return (
    <>
      <rect width="640" height="360" fill={INK} />
      {[80, 160, 240, 320, 400, 480, 560].map((x) => (
        <line
          key={`v${x}`}
          x1={x}
          y1={0}
          x2={x}
          y2={360}
          stroke={CREAM}
          strokeOpacity={0.03}
        />
      ))}
      {[72, 144, 216, 288].map((y) => (
        <line
          key={`h${y}`}
          x1={0}
          y1={y}
          x2={640}
          y2={y}
          stroke={CREAM}
          strokeOpacity={0.03}
        />
      ))}
    </>
  );
}

/** X1 top-up → note → X2 send, Ghost pays SOL */
export function DiagramGasFlow() {
  return (
    <DiagramCard
      fig="Fig. 01"
      title="Ghost Gas flow"
      meta={[
        ["Fee", "Cost + 1–2%"],
        ["Fee payer", "Relayer"],
        ["Tokens", "X2 → A1"],
      ]}
      ariaLabel="Diagram of Ghost Gas: X1 tops up USDC for a gas note, X2 signs a transfer, Ghost pays SOL"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <ArrowDefs id="m-gas" />
        <GridBackdrop />
        <Box x={40} y={130} w={120} h={70} label="X1" sub="funds USDC" />
        <Box
          x={220}
          y={40}
          w={200}
          h={70}
          label="Ghost treasury"
          sub="issues gas note"
          fill={SUN_SOFT}
        />
        <Box
          x={220}
          y={220}
          w={200}
          h={70}
          label="Relayer"
          sub="feePayer · pays SOL"
          fill={SUN_SOFT}
        />
        <Box x={480} y={130} w={120} h={70} label="X2 → A1" sub="0 SOL OK" />
        <Arrow markerId="m-gas" x1={160} y1={155} x2={220} y2={90} label="top up" />
        <Arrow markerId="m-gas" x1={320} y1={110} x2={320} y2={220} label="note" />
        <Arrow markerId="m-gas" x1={420} y1={255} x2={480} y2={180} label="sponsor" />
        <Arrow markerId="m-gas" x1={160} y1={180} x2={480} y2={180} />
        <Footnote text="NO SOL FROM X1 TO X2" />
      </svg>
    </DiagramCard>
  );
}

/** SOL required by network vs USDC prepaid to Ghost */
export function DiagramUsdcFee() {
  return (
    <DiagramCard
      fig="Fig. 02"
      title="Paying gas in USDC"
      meta={[
        ["Network", "SOL only"],
        ["You pay", "USDC note"],
        ["Ghost pays", "SOL fee"],
      ]}
      ariaLabel="Diagram showing Solana requires SOL fees while Ghost converts prepaid USDC into sponsored SOL"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <ArrowDefs id="m-usdc" />
        <GridBackdrop />
        <Box x={48} y={120} w={150} h={90} label="Your wallet" sub="signs USDC" />
        <Box
          x={245}
          y={50}
          w={150}
          h={80}
          label="Gas note"
          sub="prepaid USDC"
          fill={SUN_SOFT}
        />
        <Box
          x={245}
          y={200}
          w={150}
          h={80}
          label="Relayer"
          sub="pays SOL"
          fill={SUN_SOFT}
        />
        <Box x={442} y={120} w={150} h={90} label="Solana" sub="fee in SOL" />
        <Arrow markerId="m-usdc" x1={198} y1={150} x2={245} y2={110} label="debit" />
        <Arrow markerId="m-usdc" x1={395} y1={240} x2={442} y2={180} label="fee" />
        <Arrow markerId="m-usdc" x1={198} y1={180} x2={442} y2={180} label="transfer" />
        <Footnote text="NETWORK FEE STAYS SOL · YOU SETTLE IN USDC" />
      </svg>
    </DiagramCard>
  );
}

/** Deposit into pool, withdraw elsewhere without a visible link */
export function DiagramShieldFlow() {
  return (
    <DiagramCard
      fig="Fig. 03"
      title="Ghost Shield flow"
      meta={[
        ["Denom", "1 USDC"],
        ["Proof", "Groth16"],
        ["Leaves", "1,024"],
      ]}
      ariaLabel="Diagram of Ghost Shield: deposit into a pool then withdraw to a fresh wallet with a zero-knowledge proof"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <ArrowDefs id="m-shield" />
        <GridBackdrop />
        <Box x={36} y={130} w={120} h={70} label="Wallet A" sub="deposit 1 USDC" />
        <Box
          x={220}
          y={100}
          w={200}
          h={120}
          label="Shield pool"
          sub="Merkle tree · notes"
          fill={SUN_SOFT}
        />
        <Box x={484} y={130} w={120} h={70} label="Wallet B" sub="0.99 USDC" />
        <Arrow markerId="m-shield" x1={156} y1={165} x2={220} y2={165} label="commit" />
        <Arrow
          markerId="m-shield"
          x1={420}
          y1={165}
          x2={484}
          y2={165}
          label="ZK withdraw"
        />
        <Label x={320} y={280} size={10} fill={SUN}>
          NO ON-CHAIN LINK A → B
        </Label>
        <Footnote text="DEPOSIT · WAIT · PROVE · WITHDRAW" />
      </svg>
    </DiagramCard>
  );
}

/** What is Ghost Labs - two products side by side */
export function DiagramWhatIsGhost() {
  return (
    <DiagramCard
      fig="Fig. 04"
      title="Ghost Labs products"
      meta={[
        ["Gas", "Prepaid USDC"],
        ["Shield", "Private pool"],
        ["Trust", "Relayer"],
      ]}
      ariaLabel="Diagram of Ghost Labs with Ghost Gas prepaid credits and Ghost Shield private pool"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <GridBackdrop />
        <Label x={320} y={36} size={12} fill={SUN} weight={500}>
          GHOST LABS
        </Label>
        <line x1={40} y1={52} x2={600} y2={52} stroke={CREAM} strokeOpacity={0.12} />

        <Box x={40} y={80} w={260} h={200} label="" fill={CREAM_SOFT} />
        <Label x={170} y={110} size={12}>
          GHOST GAS
        </Label>
        <Label x={170} y={132} size={9} opacity={0.5}>
          prepaid credits
        </Label>
        <Pill x={70} y={155} w={200} h={28} label="X1 tops up USDC" />
        <Pill x={70} y={195} w={200} h={28} label="gas note issued" />
        <Pill x={70} y={235} w={200} h={28} label="X2 sends · 0 SOL" />

        <Box x={340} y={80} w={260} h={200} label="" fill={CREAM_SOFT} />
        <Label x={470} y={110} size={12}>
          GHOST SHIELD
        </Label>
        <Label x={470} y={132} size={9} opacity={0.5}>
          fixed 1 USDC pool
        </Label>
        <Pill x={370} y={155} w={200} h={28} label="deposit note" />
        <Pill x={370} y={195} w={200} h={28} label="ZK prove" />
        <Pill x={370} y={235} w={200} h={28} label="withdraw elsewhere" />

        <Footnote text="GAS IS PRIMARY · SHIELD IS OPTIONAL" />
      </svg>
    </DiagramCard>
  );
}

/** SOL handoff links wallets - Ghost removes it */
export function DiagramSolFundingLink() {
  return (
    <DiagramCard
      fig="Fig. 05"
      title="The SOL funding leak"
      meta={[
        ["Leak", "X1 → X2 SOL"],
        ["Visible", "On explorers"],
        ["Fix", "Gas note"],
      ]}
      ariaLabel="Before and after diagram: funding a wallet with SOL links identities; Ghost Gas removes that handoff"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <ArrowDefs id="m-link" />
        <GridBackdrop />

        <Label x={160} y={40} size={10} opacity={0.5}>
          BEFORE
        </Label>
        <Box x={40} y={70} w={100} h={56} label="X1" sub="funder" />
        <Box x={180} y={70} w={100} h={56} label="X2" sub="new wallet" />
        <Arrow markerId="m-link" x1={140} y1={98} x2={180} y2={98} label="SOL" />
        <Label x={160} y={160} size={9} fill={SUN}>
          PUBLIC LINK
        </Label>

        <line x1={320} y1={60} x2={320} y2={280} stroke={CREAM} strokeOpacity={0.15} />

        <Label x={480} y={40} size={10} opacity={0.5}>
          WITH GHOST
        </Label>
        <Box x={360} y={70} w={100} h={56} label="X1" sub="USDC top-up" />
        <Box
          x={480}
          y={160}
          w={120}
          h={56}
          label="Ghost"
          sub="pays SOL"
          fill={SUN_SOFT}
        />
        <Box x={360} y={250} w={100} h={56} label="X2" sub="0 SOL" />
        <Arrow markerId="m-link" x1={410} y1={126} x2={480} y2={170} label="note" />
        <Arrow markerId="m-link" x1={480} y1={216} x2={410} y2={250} label="sponsor" />
        <Label x={480} y={330} size={9} fill={SUN}>
          NO X1→X2 SOL
        </Label>
      </svg>
    </DiagramCard>
  );
}

/** Anatomy of a sponsored / gasless transaction */
export function DiagramFeeSponsorship() {
  return (
    <DiagramCard
      fig="Fig. 06"
      title="Sponsored transaction anatomy"
      meta={[
        ["Signer", "User"],
        ["Fee payer", "Relayer"],
        ["Network", "SOL fee"],
      ]}
      ariaLabel="Diagram of a gasless Solana transaction with user signer and relayer fee payer"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <ArrowDefs id="m-spon" />
        <GridBackdrop />
        <Box
          x={80}
          y={50}
          w={480}
          h={220}
          label=""
          fill={CREAM_SOFT}
        />
        <Label x={320} y={78} size={11} opacity={0.55}>
          ONE TRANSACTION
        </Label>

        <Box x={110} y={100} w={180} h={70} label="Instructions" sub="SPL transfer…" />
        <Box
          x={350}
          y={100}
          w={180}
          h={70}
          label="Fee payer"
          sub="relayer key"
          fill={SUN_SOFT}
        />
        <Box x={110} y={190} w={180} h={50} label="User signature" />
        <Box
          x={350}
          y={190}
          w={180}
          h={50}
          label="Relayer signature"
          fill={SUN_SOFT}
        />

        <Arrow markerId="m-spon" x1={320} y1={270} x2={320} y2={300} />
        <Label x={320} y={330} size={10} fill={SUN}>
          LANDS ON SOLANA · FEE IN SOL
        </Label>
      </svg>
    </DiagramCard>
  );
}

/** Competitive landscape privacy tools */
export function DiagramPrivacyCompare() {
  return (
    <DiagramCard
      fig="Fig. 07"
      title="Solana privacy landscape"
      meta={[
        ["Ghost", "Gas + Shield"],
        ["Focus", "USDC"],
        ["Proof", "ZK pool"],
      ]}
      ariaLabel="Comparison map of Ghost, Privacy Cash, Elusiv, and Light Protocol"
      aspect="3/2"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <GridBackdrop />
        {[
          { x: 36, title: "GHOST", lines: ["Gas notes", "1 USDC pool", "Relayer"] },
          { x: 178, title: "PRIVACY CASH", lines: ["Pool UX", "Compliance", "Relayers"] },
          { x: 320, title: "ELUSIV", lines: ["ZK history", "Paused /", "evolved"] },
          { x: 462, title: "LIGHT", lines: ["ZK compression", "Infra", "Helius"] },
        ].map((col) => (
          <g key={col.title}>
            <rect
              x={col.x}
              y={48}
              width={130}
              height={240}
              fill={col.title === "GHOST" ? SUN_SOFT : CREAM_SOFT}
              stroke={col.title === "GHOST" ? SUN : STROKE}
              strokeWidth={1}
              strokeOpacity={col.title === "GHOST" ? 0.7 : 1}
            />
            <Label x={col.x + 65} y={80} size={10} fill={col.title === "GHOST" ? SUN : CREAM}>
              {col.title}
            </Label>
            {col.lines.map((line, i) => (
              <Label
                key={line}
                x={col.x + 65}
                y={130 + i * 36}
                size={10}
                opacity={0.7}
              >
                {line}
              </Label>
            ))}
          </g>
        ))}
        <Footnote text="PICK BY JOB · GAS VS POOL VS INFRA" />
      </svg>
    </DiagramCard>
  );
}

/** Journey from hackathon to Solana */
export function DiagramBuildingJourney() {
  return (
    <DiagramCard
      fig="Fig. 08"
      title="From Bengaluru to Solana"
      meta={[
        ["Start", "BNB Hack"],
        ["Pivot", "Solana"],
        ["Live", "Mainnet Gas"],
      ]}
      ariaLabel="Timeline of Ghost from BNB Hack Bengaluru to Solana mainnet"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <ArrowDefs id="m-journey" />
        <GridBackdrop />
        <line
          x1={70}
          y1={180}
          x2={570}
          y2={180}
          stroke={SUN}
          strokeWidth={1.5}
        />
        {[
          { x: 90, label: "BNB HACK", sub: "Bengaluru" },
          { x: 250, label: "ADVISORS", sub: "scope cut" },
          { x: 410, label: "REBUILD", sub: "Solana + ZK" },
          { x: 550, label: "MAINNET", sub: "Ghost Gas" },
        ].map((n, i) => (
          <g key={n.label}>
            <circle cx={n.x} cy={180} r={8} fill={INK} stroke={SUN} strokeWidth={1.5} />
            <circle cx={n.x} cy={180} r={3} fill={SUN} />
            <Label x={n.x} y={i % 2 === 0 ? 130 : 230} size={11}>
              {n.label}
            </Label>
            <Label x={n.x} y={i % 2 === 0 ? 148 : 248} size={9} opacity={0.5}>
              {n.sub}
            </Label>
          </g>
        ))}
        <Footnote text="SHIP GAS FIRST · SHIELD OPTIONAL" y={320} />
      </svg>
    </DiagramCard>
  );
}

/** Kora vs Ghost Gas */
export function DiagramKoraVsGhost() {
  return (
    <DiagramCard
      fig="Fig. 09"
      title="Kora vs Ghost Gas"
      meta={[
        ["Kora", "Foundation"],
        ["Ghost", "USDC notes"],
        ["Shared", "Fee payer"],
      ]}
      ariaLabel="Side-by-side comparison of Solana Foundation Kora and Ghost Gas"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <GridBackdrop />
        <Box x={40} y={50} w={250} h={240} label="" fill={CREAM_SOFT} />
        <Label x={165} y={85} size={12}>
          KORA
        </Label>
        <Label x={165} y={108} size={9} opacity={0.5}>
          Foundation relayer
        </Label>
        {["Policy configs", "App integration", "SOL sponsorship", "No gas notes"].map(
          (t, i) => (
            <Label key={t} x={165} y={150 + i * 32} size={10} opacity={0.75}>
              {t}
            </Label>
          ),
        )}

        <Box x={350} y={50} w={250} h={240} label="" fill={SUN_SOFT} stroke={SUN} />
        <Label x={475} y={85} size={12} fill={SUN}>
          GHOST GAS
        </Label>
        <Label x={475} y={108} size={9} opacity={0.55}>
          Prepaid USDC
        </Label>
        {["Gas notes", "X1 funds X2 send", "No SOL handoff", "Cost + 1–2% fee"].map(
          (t, i) => (
            <Label key={t} x={475} y={150 + i * 32} size={10} opacity={0.85}>
              {t}
            </Label>
          ),
        )}
        <Footnote text="BOTH SPONSOR FEES · DIFFERENT JOBS" />
      </svg>
    </DiagramCard>
  );
}

/** Tornado Cash style options on Solana */
export function DiagramTornadoOptions() {
  return (
    <DiagramCard
      fig="Fig. 10"
      title="Private transfer options"
      meta={[
        ["Model", "Fixed denom"],
        ["Proof", "ZK"],
        ["Caution", "Compliance"],
      ]}
      ariaLabel="Map of Tornado-like private transfer options on Solana including Ghost Shield"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <ArrowDefs id="m-tornado" />
        <GridBackdrop />
        <Box
          x={200}
          y={40}
          w={240}
          h={60}
          label="Tornado pattern"
          sub="deposit · mix · withdraw"
          fill={CREAM_SOFT}
        />
        <Arrow markerId="m-tornado" x1={240} y1={100} x2={140} y2={150} />
        <Arrow markerId="m-tornado" x1={320} y1={100} x2={320} y2={150} />
        <Arrow markerId="m-tornado" x1={400} y1={100} x2={500} y2={150} />

        <Box x={40} y={160} w={160} h={90} label="Ghost Shield" sub="1 USDC · ZK" fill={SUN_SOFT} />
        <Box x={240} y={160} w={160} h={90} label="Privacy Cash" sub="pool UX" />
        <Box x={440} y={160} w={160} h={90} label="Other pools" sub="verify first" />

        <Footnote text="SAME IDEA · DIFFERENT TRUST AND RULES" />
      </svg>
    </DiagramCard>
  );
}

/** Shielded pool building blocks */
export function DiagramShieldedPool() {
  return (
    <DiagramCard
      fig="Fig. 11"
      title="Shielded pool building blocks"
      meta={[
        ["Commit", "Note hash"],
        ["Nullifier", "Spend once"],
        ["Merkle", "Anonymity"],
      ]}
      ariaLabel="Diagram of commitments, nullifiers, and Merkle tree in a shielded pool"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <ArrowDefs id="m-pool" />
        <GridBackdrop />
        <Box x={40} y={120} w={130} h={70} label="Deposit" sub="note secret" />
        <Box
          x={210}
          y={40}
          w={140}
          h={60}
          label="Commitment"
          sub="leaf hash"
          fill={SUN_SOFT}
        />
        <Box
          x={210}
          y={210}
          w={140}
          h={60}
          label="Nullifier"
          sub="prevent double"
          fill={SUN_SOFT}
        />
        {/* Merkle triangle */}
        <path
          d="M420 90 L560 90 L490 40 Z"
          fill="none"
          stroke={SUN}
          strokeWidth={1.2}
        />
        <Label x={490} y={78} size={9} fill={SUN}>
          ROOT
        </Label>
        <line x1={450} y1={90} x2={450} y2={130} stroke={STROKE} />
        <line x1={530} y1={90} x2={530} y2={130} stroke={STROKE} />
        <rect x={430} y={130} width={40} height={28} fill="none" stroke={STROKE} />
        <rect x={510} y={130} width={40} height={28} fill="none" stroke={STROKE} />
        <Label x={490} y={190} size={10}>
          MERKLE TREE
        </Label>
        <Label x={490} y={210} size={9} opacity={0.5}>
          anonymity set
        </Label>

        <Arrow markerId="m-pool" x1={170} y1={140} x2={210} y2={90} />
        <Arrow markerId="m-pool" x1={170} y1={170} x2={210} y2={220} />
        <Arrow markerId="m-pool" x1={350} y1={70} x2={420} y2={70} label="insert" />
        <Footnote text="PROVE MEMBERSHIP · REVEAL NULLIFIER" />
      </svg>
    </DiagramCard>
  );
}

/** 2026 ways to pay gas in USDC */
export function DiagramGasUsdc2026() {
  return (
    <DiagramCard
      fig="Fig. 12"
      title="Ways to pay gas in USDC"
      meta={[
        ["Native", "SOL fee"],
        ["Settle", "USDC"],
        ["Ghost", "Prepaid"],
      ]}
      ariaLabel="Five approaches to paying Solana gas settled in USDC"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <GridBackdrop />
        {[
          { y: 48, n: "01", t: "Wallet gasless" },
          { y: 98, n: "02", t: "Kora fee relayer" },
          { y: 148, n: "03", t: "DIY fee payer" },
          { y: 198, n: "04", t: "Ghost Gas notes", hot: true },
          { y: 248, n: "05", t: "Privacy pool withdraw" },
        ].map((row) => (
          <g key={row.n}>
            <rect
              x={60}
              y={row.y}
              width={520}
              height={40}
              fill={row.hot ? SUN_SOFT : CREAM_SOFT}
              stroke={row.hot ? SUN : STROKE}
              strokeWidth={1}
            />
            <Label
              x={90}
              y={row.y + 25}
              size={11}
              anchor="start"
              fill={row.hot ? SUN : CREAM}
            >
              {row.n}
            </Label>
            <Label
              x={140}
              y={row.y + 25}
              size={11}
              anchor="start"
              fill={row.hot ? SUN : CREAM}
            >
              {row.t}
            </Label>
          </g>
        ))}
        <Footnote text="NETWORK STILL WANTS SOL · SETTLEMENT VARIES" y={320} />
      </svg>
    </DiagramCard>
  );
}

/** Why wallet needs SOL */
export function DiagramWhyNeedSol() {
  return (
    <DiagramCard
      fig="Fig. 13"
      title="Why wallets need SOL"
      meta={[
        ["Fee", "Lamports"],
        ["Rent", "ATA deposit"],
        ["Bypass", "Fee payer"],
      ]}
      ariaLabel="Diagram of Solana transaction fee and token account rent requiring SOL"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <ArrowDefs id="m-needsol" />
        <GridBackdrop />
        <Box x={40} y={120} w={140} h={80} label="Your wallet" sub="holds USDC" />
        <Box
          x={250}
          y={50}
          w={160}
          h={70}
          label="Tx fee"
          sub="must be SOL"
          fill={SUN_SOFT}
        />
        <Box
          x={250}
          y={200}
          w={160}
          h={70}
          label="ATA rent"
          sub="new accounts"
          fill={SUN_SOFT}
        />
        <Box x={460} y={120} w={140} h={80} label="Network" sub="rejects 0 SOL" />
        <Arrow markerId="m-needsol" x1={180} y1={145} x2={250} y2={100} />
        <Arrow markerId="m-needsol" x1={180} y1={175} x2={250} y2={220} />
        <Arrow markerId="m-needsol" x1={410} y1={85} x2={460} y2={145} />
        <Arrow markerId="m-needsol" x1={410} y1={235} x2={460} y2={175} />
        <Footnote text="GHOST RELAYER COVERS BOTH WHEN POLICY ALLOWS" />
      </svg>
    </DiagramCard>
  );
}

/** Private withdraw without linking */
export function DiagramPrivateWithdraw() {
  return (
    <DiagramCard
      fig="Fig. 14"
      title="Breaking the two links"
      meta={[
        ["Link 1", "Deposit trace"],
        ["Link 2", "SOL top-up"],
        ["Tool", "Shield + Gas"],
      ]}
      ariaLabel="Diagram showing deposit unlink via Shield and SOL unlink via Gas"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <ArrowDefs id="m-privw" />
        <GridBackdrop />
        <Box x={40} y={60} w={120} h={60} label="Wallet A" />
        <Box
          x={240}
          y={40}
          w={160}
          h={100}
          label="Shield pool"
          sub="breaks deposit link"
          fill={SUN_SOFT}
        />
        <Box x={480} y={60} w={120} h={60} label="Wallet B" />
        <Arrow markerId="m-privw" x1={160} y1={90} x2={240} y2={90} label="deposit" />
        <Arrow markerId="m-privw" x1={400} y1={90} x2={480} y2={90} label="withdraw" />

        <line x1={40} y1={180} x2={600} y2={180} stroke={CREAM} strokeOpacity={0.12} />

        <Box x={40} y={220} w={120} h={60} label="Funder" />
        <Box
          x={240}
          y={210}
          w={160}
          h={80}
          label="Ghost Gas"
          sub="breaks SOL link"
          fill={SUN_SOFT}
        />
        <Box x={480} y={220} w={120} h={60} label="Wallet B" sub="0 SOL send" />
        <Arrow markerId="m-privw" x1={160} y1={250} x2={240} y2={250} label="USDC" />
        <Arrow markerId="m-privw" x1={400} y1={250} x2={480} y2={250} label="sponsor" />
        <Footnote text="BOTH LINKS MATTER · FIX BOTH" y={330} />
      </svg>
    </DiagramCard>
  );
}

/** Pay-as-you-go proposed same-tx fee */
export function DiagramPaygProposed() {
  return (
    <DiagramCard
      fig="Fig. 15"
      title="Pay-as-you-go (proposed)"
      meta={[
        ["Status", "Proposed"],
        ["Settle", "Same tx"],
        ["Live today", "Gas notes"],
      ]}
      ariaLabel="Proposed pay-as-you-go layout charging USDC fee inside the same sponsored transaction"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <GridBackdrop />
        <Box
          x={70}
          y={50}
          w={500}
          h={230}
          label=""
          fill={CREAM_SOFT}
        />
        <Label x={320} y={80} size={11} fill={SUN}>
          PROPOSED SINGLE TX
        </Label>
        <Pill x={110} y={110} w={420} h={36} label="1 · SPL transfer user → recipient" />
        <Pill x={110} y={160} w={420} h={36} label="2 · USDC fee user → Ghost treasury" />
        <Pill x={110} y={210} w={420} h={36} label="3 · Relayer feePayer pays SOL" />
        <Footnote text="NOT LIVE · USE PREPAID NOTES TODAY" />
      </svg>
    </DiagramCard>
  );
}

/** First week on mainnet */
export function DiagramFirstWeek() {
  return (
    <DiagramCard
      fig="Fig. 16"
      title="First week on mainnet"
      meta={[
        ["Focus", "Ghost Gas"],
        ["Shield", "Optional"],
        ["Mode", "Ship learn"],
      ]}
      ariaLabel="Launch board showing Ghost Gas live on mainnet with Shield optional"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <GridBackdrop />
        {[
          { x: 40, t: "GAS LIVE", s: "credits · send" },
          { x: 230, t: "RELAYER", s: "fee payer" },
          { x: 420, t: "USDC", s: "Circle mint" },
        ].map((c) => (
          <g key={c.t}>
            <rect
              x={c.x}
              y={60}
              width={170}
              height={110}
              fill={SUN_SOFT}
              stroke={SUN}
              strokeWidth={1}
            />
            <Label x={c.x + 85} y={110} size={13} fill={SUN}>
              {c.t}
            </Label>
            <Label x={c.x + 85} y={136} size={10} opacity={0.55}>
              {c.s}
            </Label>
          </g>
        ))}
        <Box x={40} y={210} w={560} h={70} label="Still hardening" sub="allowlists · fees · ops · Shield off until ready" />
        <Footnote text="WEEK ONE · GAS FIRST" y={330} />
      </svg>
    </DiagramCard>
  );
}

/** Fees explained */
export function DiagramFeesExplained() {
  return (
    <DiagramCard
      fig="Fig. 17"
      title="Ghost fee model"
      meta={[
        ["Gas", "Cost + 1–2%"],
        ["Shield", "1% on-chain"],
        ["SOL", "Relayer"],
      ]}
      ariaLabel="Diagram of Ghost Gas network-cost debit plus platform fee and Shield pool fee"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <ArrowDefs id="m-fees" />
        <GridBackdrop />
        <Box x={40} y={80} w={160} h={80} label="User" sub="pays USDC" />
        <Box
          x={240}
          y={50}
          w={160}
          h={70}
          label="Gas fee"
          sub="cost + 1–2%"
          fill={SUN_SOFT}
        />
        <Box
          x={240}
          y={200}
          w={160}
          h={70}
          label="Shield fee"
          sub="1% on-chain"
          fill={SUN_SOFT}
        />
        <Box x={440} y={80} w={160} h={80} label="Relayer" sub="pays SOL fee" />
        <Box x={440} y={200} w={160} h={70} label="Treasury" sub="USDC lands" />
        <Arrow markerId="m-fees" x1={200} y1={110} x2={240} y2={90} />
        <Arrow markerId="m-fees" x1={200} y1={140} x2={240} y2={220} />
        <Arrow markerId="m-fees" x1={400} y1={85} x2={440} y2={110} label="SOL" />
        <Arrow markerId="m-fees" x1={400} y1={235} x2={440} y2={235} label="USDC" />
        <Footnote text="DEBIT FOLLOWS THE SEND · PLUS PLATFORM FEE" />
      </svg>
    </DiagramCard>
  );
}

/** ATA explained */
export function DiagramAtaExplained() {
  return (
    <DiagramCard
      fig="Fig. 18"
      title="Wallet vs token account"
      meta={[
        ["Wallet", "Owner key"],
        ["ATA", "USDC vault"],
        ["Rent", "SOL deposit"],
      ]}
      ariaLabel="Diagram showing a Solana wallet owning an Associated Token Account for USDC"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <ArrowDefs id="m-ata" />
        <GridBackdrop />
        <Box
          x={80}
          y={60}
          w={200}
          h={220}
          label=""
          fill={CREAM_SOFT}
        />
        <Label x={180} y={100} size={12}>
          WALLET
        </Label>
        <Label x={180} y={122} size={9} opacity={0.5}>
          system account
        </Label>
        <Label x={180} y={180} size={10} opacity={0.7}>
          owns keys
        </Label>
        <Label x={180} y={210} size={10} opacity={0.7}>
          signs txs
        </Label>

        <Arrow markerId="m-ata" x1={280} y1={170} x2={340} y2={170} label="owns" />

        <Box
          x={360}
          y={60}
          w={200}
          h={220}
          label=""
          fill={SUN_SOFT}
          stroke={SUN}
        />
        <Label x={460} y={100} size={12} fill={SUN}>
          USDC ATA
        </Label>
        <Label x={460} y={122} size={9} opacity={0.55}>
          token account
        </Label>
        <Label x={460} y={180} size={10} opacity={0.75}>
          holds balance
        </Label>
        <Label x={460} y={210} size={10} opacity={0.75}>
          needs rent SOL
        </Label>

        <Footnote text="NEW RECIPIENT = CREATE ATA FIRST" />
      </svg>
    </DiagramCard>
  );
}

/** Is Ghost safe - trust layers */
export function DiagramIsSafe() {
  return (
    <DiagramCard
      fig="Fig. 19"
      title="Trust boundaries"
      meta={[
        ["On-chain", "Programs"],
        ["Relayer", "Trusted ops"],
        ["You", "Keys + notes"],
      ]}
      ariaLabel="Layer diagram of what Ghost enforces on-chain versus what the relayer is trusted with"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <GridBackdrop />
        {[
          { y: 40, h: 70, t: "YOUR KEYS & NOTES", s: "you control secrets", hot: true },
          { y: 120, h: 70, t: "ON-CHAIN PROGRAMS", s: "proofs · transfers · rules" },
          { y: 200, h: 70, t: "RELAYER", s: "fee pay · debit · submit" },
        ].map((layer) => (
          <g key={layer.t}>
            <rect
              x={80}
              y={layer.y}
              width={480}
              height={layer.h}
              fill={layer.hot ? SUN_SOFT : CREAM_SOFT}
              stroke={layer.hot ? SUN : STROKE}
              strokeWidth={1}
            />
            <Label
              x={320}
              y={layer.y + 30}
              size={12}
              fill={layer.hot ? SUN : CREAM}
            >
              {layer.t}
            </Label>
            <Label x={320} y={layer.y + 52} size={9} opacity={0.55}>
              {layer.s}
            </Label>
          </g>
        ))}
        <Footnote text="MALICIOUS RELAYER RISK IS REAL · KEEP LIMITS TIGHT" y={320} />
      </svg>
    </DiagramCard>
  );
}

/** Add gasless to your app - pipeline */
export function DiagramGaslessApp() {
  return (
    <DiagramCard
      fig="Fig. 20"
      title="App integration pipeline"
      meta={[
        ["X1", "Deposit"],
        ["Note", "Credit"],
        ["X2", "Prepare"],
      ]}
      ariaLabel="Seven-step pipeline to add Ghost Gas gasless USDC transfers to an app"
      aspect="3/2"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <ArrowDefs id="m-app" />
        <GridBackdrop />
        {[
          { x: 36, y: 50, t: "01 Config" },
          { x: 176, y: 50, t: "02 Quote" },
          { x: 316, y: 50, t: "03 Note" },
          { x: 456, y: 50, t: "04 Top-up" },
          { x: 106, y: 170, t: "05 Register" },
          { x: 246, y: 170, t: "06 Prepare" },
          { x: 386, y: 170, t: "07 Submit" },
        ].map((s, i) => (
          <g key={s.t}>
            <rect
              x={s.x}
              y={s.y}
              width={120}
              height={70}
              fill={i === 6 ? SUN_SOFT : CREAM_SOFT}
              stroke={i === 6 ? SUN : STROKE}
              strokeWidth={1}
            />
            <Label x={s.x + 60} y={s.y + 40} size={11} fill={i === 6 ? SUN : CREAM}>
              {s.t}
            </Label>
          </g>
        ))}
        <Arrow markerId="m-app" x1={156} y1={85} x2={176} y2={85} />
        <Arrow markerId="m-app" x1={296} y1={85} x2={316} y2={85} />
        <Arrow markerId="m-app" x1={436} y1={85} x2={456} y2={85} />
        <Arrow markerId="m-app" x1={516} y1={120} x2={466} y2={170} />
        <Arrow markerId="m-app" x1={226} y1={205} x2={246} y2={205} />
        <Arrow markerId="m-app" x1={366} y1={205} x2={386} y2={205} />
        <Footnote text="DEPOSIT API → PREPARE → SUBMIT" />
      </svg>
    </DiagramCard>
  );
}

/** Relayer role for privacy withdrawals and gas */
export function DiagramRelayerRole() {
  return (
    <DiagramCard
      fig="Fig. 21"
      title="What the relayer does"
      meta={[
        ["Shield", "Submit proof"],
        ["Gas", "Fee payer"],
        ["Limit", "No note secret"],
      ]}
      ariaLabel="Diagram of Ghost relayer duties for Shield withdrawals and Gas sponsorship"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <ArrowDefs id="m-rel" />
        <GridBackdrop />
        <Box
          x={220}
          y={120}
          w={200}
          h={100}
          label="Relayer"
          sub="trusted operator"
          fill={SUN_SOFT}
        />
        <Box x={40} y={50} w={140} h={70} label="User" sub="proof / note" />
        <Box x={460} y={50} w={140} h={70} label="Solana" sub="lands tx" />
        <Box x={40} y={230} w={140} h={70} label="Shield" sub="withdraw path" />
        <Box x={460} y={230} w={140} h={70} label="Gas" sub="sponsor path" />

        <Arrow markerId="m-rel" x1={180} y1={85} x2={220} y2={140} />
        <Arrow markerId="m-rel" x1={420} y1={150} x2={460} y2={100} label="broadcast" />
        <Arrow markerId="m-rel" x1={180} y1={250} x2={220} y2={200} label="proof" />
        <Arrow markerId="m-rel" x1={420} y1={200} x2={460} y2={250} label="feePayer" />
        <Footnote text="CANNOT SPEND YOUR NOTE WITHOUT THE SECRET" />
      </svg>
    </DiagramCard>
  );
}

const DIAGRAMS = {
  "gas-flow": DiagramGasFlow,
  "usdc-fee": DiagramUsdcFee,
  "shield-flow": DiagramShieldFlow,
  "what-is-ghost": DiagramWhatIsGhost,
  "sol-funding-link": DiagramSolFundingLink,
  "fee-sponsorship": DiagramFeeSponsorship,
  "privacy-compare": DiagramPrivacyCompare,
  "building-journey": DiagramBuildingJourney,
  "kora-vs-ghost": DiagramKoraVsGhost,
  "tornado-options": DiagramTornadoOptions,
  "shielded-pool": DiagramShieldedPool,
  "gas-usdc-2026": DiagramGasUsdc2026,
  "why-need-sol": DiagramWhyNeedSol,
  "private-withdraw": DiagramPrivateWithdraw,
  "payg-proposed": DiagramPaygProposed,
  "first-week": DiagramFirstWeek,
  "fees-explained": DiagramFeesExplained,
  "ata-explained": DiagramAtaExplained,
  "is-safe": DiagramIsSafe,
  "gasless-app": DiagramGaslessApp,
  "relayer-role": DiagramRelayerRole,
} as const;

export type BlogDiagramId = keyof typeof DIAGRAMS;

export function BlogDiagram({ id }: { id: string }) {
  const Comp = DIAGRAMS[id as BlogDiagramId];
  if (!Comp) return null;
  return <Comp />;
}
