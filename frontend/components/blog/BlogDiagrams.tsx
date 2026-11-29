import type { ReactNode } from "react";

const CREAM = "#fefbf6";
const SUN = "#ffec88";
const INK = "#252324";
const MONO = "var(--font-geist-mono), ui-monospace, monospace";

function DiagramCard({
  fig,
  title,
  meta,
  children,
  ariaLabel,
}: {
  fig: string;
  title: string;
  meta: [string, string][];
  children: ReactNode;
  ariaLabel: string;
}) {
  return (
    <figure className="my-10 overflow-hidden border border-ink/15 bg-night text-cream">
      <figcaption className="flex items-center justify-between border-b border-cream/10 px-4 py-3 font-mono text-[10px] uppercase tracking-[0.08em] text-cream/55">
        <span className="flex items-center gap-2">
          <span className="h-[6px] w-[6px] bg-sun" />
          {fig}
        </span>
        <span>{title}</span>
      </figcaption>
      <div className="relative aspect-[16/9] w-full" role="img" aria-label={ariaLabel}>
        {children}
      </div>
      <dl className="grid grid-cols-3 border-t border-cream/10 font-mono text-[10px] uppercase tracking-[0.06em]">
        {meta.map(([k, v]) => (
          <div key={k} className="border-l border-cream/10 px-4 py-3 first:border-0">
            <dt className="text-cream/40">{k}</dt>
            <dd className="mt-1 text-cream/85">{v}</dd>
          </div>
        ))}
      </dl>
    </figure>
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
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  sub?: string;
  fill?: string;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        fill={fill}
        stroke={CREAM}
        strokeOpacity={0.45}
        strokeWidth={1}
      />
      <text
        x={x + w / 2}
        y={sub ? y + h / 2 - 4 : y + h / 2 + 4}
        textAnchor="middle"
        fontSize={11}
        fontFamily={MONO}
        letterSpacing="0.04em"
        fill={CREAM}
      >
        {label}
      </text>
      {sub ? (
        <text
          x={x + w / 2}
          y={y + h / 2 + 12}
          textAnchor="middle"
          fontSize={9}
          fontFamily={MONO}
          letterSpacing="0.04em"
          fill={CREAM}
          fillOpacity={0.5}
        >
          {sub}
        </text>
      ) : null}
    </g>
  );
}

function Arrow({
  x1,
  y1,
  x2,
  y2,
  label,
  markerId,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label?: string;
  markerId: string;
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
        markerEnd={`url(#${markerId})`}
      />
      {label ? (
        <text
          x={midX}
          y={midY - 8}
          textAnchor="middle"
          fontSize={9}
          fontFamily={MONO}
          fill={SUN}
          letterSpacing="0.05em"
        >
          {label}
        </text>
      ) : null}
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

/** X1 top-up → note → X2 send, Ghost pays SOL */
export function DiagramGasFlow() {
  return (
    <DiagramCard
      fig="Fig. 01"
      title="Ghost Gas flow"
      meta={[
        ["Fee", "0.01 USDC"],
        ["Fee payer", "Relayer"],
        ["Tokens", "X2 → A1"],
      ]}
      ariaLabel="Diagram of Ghost Gas: X1 tops up USDC for a gas note, X2 signs a transfer, Ghost pays SOL"
    >
      <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden>
        <ArrowDefs id="m-gas" />
        <rect width="640" height="360" fill={INK} />
        <Box x={40} y={130} w={120} h={70} label="X1" sub="funds USDC" />
        <Box x={220} y={40} w={200} h={70} label="Ghost treasury" sub="issues gas note" fill="rgba(255,236,136,0.08)" />
        <Box x={220} y={220} w={200} h={70} label="Relayer" sub="feePayer · pays SOL" fill="rgba(255,236,136,0.08)" />
        <Box x={480} y={130} w={120} h={70} label="X2 → A1" sub="0 SOL OK" />
        <Arrow markerId="m-gas" x1={160} y1={155} x2={220} y2={90} label="top up" />
        <Arrow markerId="m-gas" x1={320} y1={110} x2={320} y2={220} label="note" />
        <Arrow markerId="m-gas" x1={420} y1={255} x2={480} y2={180} label="sponsor" />
        <Arrow markerId="m-gas" x1={160} y1={180} x2={480} y2={180} />
        <text
          x={320}
          y={330}
          textAnchor="middle"
          fontSize={10}
          fontFamily={MONO}
          fill={CREAM}
          fillOpacity={0.45}
          letterSpacing="0.06em"
        >
          NO SOL FROM X1 TO X2
        </text>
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
        <rect width="640" height="360" fill={INK} />
        <Box x={48} y={120} w={150} h={90} label="Your wallet" sub="signs USDC" />
        <Box x={245} y={50} w={150} h={80} label="Gas note" sub="prepaid USDC" fill="rgba(255,236,136,0.08)" />
        <Box x={245} y={200} w={150} h={80} label="Relayer" sub="pays SOL" fill="rgba(255,236,136,0.08)" />
        <Box x={442} y={120} w={150} h={90} label="Solana" sub="fee in SOL" />
        <Arrow markerId="m-usdc" x1={198} y1={150} x2={245} y2={110} label="debit" />
        <Arrow markerId="m-usdc" x1={395} y1={240} x2={442} y2={180} label="fee" />
        <Arrow markerId="m-usdc" x1={198} y1={180} x2={442} y2={180} label="transfer" />
        <text
          x={320}
          y={330}
          textAnchor="middle"
          fontSize={10}
          fontFamily={MONO}
          fill={CREAM}
          fillOpacity={0.45}
          letterSpacing="0.06em"
        >
          NETWORK FEE STAYS SOL · YOU SETTLE IN USDC
        </text>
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
        <rect width="640" height="360" fill={INK} />
        <Box x={36} y={130} w={120} h={70} label="Wallet A" sub="deposit 1 USDC" />
        <Box x={220} y={100} w={200} h={120} label="Shield pool" sub="Merkle tree · notes" fill="rgba(255,236,136,0.08)" />
        <Box x={484} y={130} w={120} h={70} label="Wallet B" sub="0.99 USDC" />
        <Arrow markerId="m-shield" x1={156} y1={165} x2={220} y2={165} label="commit" />
        <Arrow markerId="m-shield" x1={420} y1={165} x2={484} y2={165} label="ZK withdraw" />
        <text
          x={320}
          y={280}
          textAnchor="middle"
          fontSize={10}
          fontFamily={MONO}
          fill={SUN}
          letterSpacing="0.06em"
        >
          NO ON-CHAIN LINK A → B
        </text>
        <text
          x={320}
          y={330}
          textAnchor="middle"
          fontSize={10}
          fontFamily={MONO}
          fill={CREAM}
          fillOpacity={0.45}
          letterSpacing="0.06em"
        >
          DEPOSIT · WAIT · PROVE · WITHDRAW
        </text>
      </svg>
    </DiagramCard>
  );
}

const DIAGRAMS = {
  "gas-flow": DiagramGasFlow,
  "usdc-fee": DiagramUsdcFee,
  "shield-flow": DiagramShieldFlow,
} as const;

export type BlogDiagramId = keyof typeof DIAGRAMS;

export function BlogDiagram({ id }: { id: string }) {
  const Comp = DIAGRAMS[id as BlogDiagramId];
  if (!Comp) return null;
  return <Comp />;
}
