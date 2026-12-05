import dagre from "@dagrejs/dagre";
import type { Edge, Node } from "@xyflow/react";
import type { IconName } from "@/components/icons/iconPaths";
import type { Resource, Step, Trail } from "@/lib/trail";

export const NODE_W = 200;
const GHOST_W = 200;
const STUB_GAP = 56;

export type StepNodeData = {
  step: Step;
  kicker: string;
  title: string;
  icon: IconName;
  selected: boolean;
  dim: boolean;
  onSelect: (n: number) => void;
};
export type GhostNodeData = { question: string | null; href: string; dim: boolean };

const KIND_LABEL: Record<Step["kind"], string> = {
  question: "Question",
  source: "Source",
  deadEnd: "Dead end",
  insight: "Insight",
  experiment: "Experiment",
  now: "What I think now",
  openThread: "Open thread",
};

const STEP_ICON: Record<Step["kind"], IconName> = {
  question: "step-question",
  source: "step-source",
  deadEnd: "step-dead-end",
  insight: "step-insight",
  experiment: "step-experiment",
  now: "step-now",
  openThread: "step-open",
};

export function resourceOf(trail: Trail, step: Step): Resource | null {
  return "resource" in step ? trail.resources.find((r) => r.key === step.resource) ?? null : null;
}

/** "2 · Video · 3:10", "3 · Book · ch.19", "4 · Dead end". */
export function stepKicker(trail: Trail, step: Step): string {
  const r = resourceOf(trail, step);
  if (step.kind === "source" && r) return [step.n, r.type, step.locator].filter(Boolean).join(" · ");
  return `${step.n} · ${KIND_LABEL[step.kind]}`;
}

export function stepTitle(trail: Trail, step: Step): string {
  if (step.kind === "source" || step.kind === "deadEnd") return resourceOf(trail, step)?.title ?? "";
  if (step.kind === "experiment") return step.title;
  return step.text;
}

export function stepIcon(trail: Trail, step: Step): IconName {
  const r = resourceOf(trail, step);
  return step.kind === "source" && r ? (`src-${r.type}` as IconName) : STEP_ICON[step.kind];
}

export const kindLabel = (step: Step) => KIND_LABEL[step.kind];

export const searchHref = (q: string) => `https://www.google.com/search?q=${encodeURIComponent(q)}`;

/** Rough rendered height: the kicker plus the serif title at ~24 characters a line. */
function estimateHeight(title: string, ghost = false): number {
  const lines = Math.max(1, Math.ceil(title.length / 24));
  return (ghost ? 64 : 46) + lines * 20;
}

/**
 * React Flow nodes and edges for a trail, laid out left to right by dagre
 * from the links alone. Open threads branch to "your turn" ghost nodes;
 * a step nobody followed (not "now", not an open thread) ends in a stub.
 */
export function buildGraph(trail: Trail, selected: number | null, onSelect: (n: number) => void) {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: "LR", nodesep: 36, ranksep: 96, marginx: 0, marginy: 0 });
  g.setDefaultEdgeLabel(() => ({}));

  const hot = new Set<string>();
  if (selected !== null) {
    hot.add(`s${selected}`);
    for (const l of trail.links) {
      if (l.from === selected) hot.add(`s${l.to}`);
      if (l.to === selected) hot.add(`s${l.from}`);
    }
  }
  const dim = (id: string) => selected !== null && !hot.has(id);

  const sizes = new Map<string, { w: number; h: number }>();
  for (const s of trail.steps) {
    const size = { w: NODE_W, h: estimateHeight(stepTitle(trail, s)) };
    sizes.set(`s${s.n}`, size);
    g.setNode(`s${s.n}`, { width: size.w, height: size.h });
  }
  for (const l of trail.links) g.setEdge(`s${l.from}`, `s${l.to}`);

  const ghosts: { id: string; from: number; question: string | null; href: string }[] = [];
  for (const s of trail.steps) {
    if (s.kind !== "openThread") continue;
    const asks = s.ask?.length ? s.ask : [null];
    asks.forEach((q, i) => {
      const id = `g${s.n}-${i}`;
      ghosts.push({ id, from: s.n, question: q, href: searchHref(q ?? s.text) });
      const h = estimateHeight(q ?? "Your turn", true);
      sizes.set(id, { w: GHOST_W, h });
      g.setNode(id, { width: GHOST_W, height: h });
      g.setEdge(`s${s.n}`, id);
    });
  }
  dagre.layout(g);

  const topLeft = (id: string) => {
    const p = g.node(id);
    const { w, h } = sizes.get(id)!;
    return { x: p.x - w / 2, y: p.y - h / 2 };
  };

  const nodes: Node[] = trail.steps.map((s) => ({
    id: `s${s.n}`,
    type: "step",
    position: topLeft(`s${s.n}`),
    style: { width: NODE_W, minHeight: sizes.get(`s${s.n}`)!.h },
    data: {
      step: s,
      kicker: stepKicker(trail, s),
      title: stepTitle(trail, s),
      icon: stepIcon(trail, s),
      selected: selected === s.n,
      dim: dim(`s${s.n}`),
      onSelect,
    } satisfies StepNodeData,
  }));
  for (const gh of ghosts) {
    nodes.push({
      id: gh.id,
      type: "ghost",
      position: topLeft(gh.id),
      style: { width: GHOST_W, minHeight: sizes.get(gh.id)!.h },
      data: { question: gh.question, href: gh.href, dim: selected !== null && selected !== gh.from } satisfies GhostNodeData,
    });
  }

  const edgeClass = (a: string, b: string) =>
    selected === null ? "" : (a === `s${selected}` || b === `s${selected}`) ? "hot" : "dim";

  const edges: Edge[] = trail.links.map((l) => ({
    id: `e${l.from}-${l.to}`,
    source: `s${l.from}`,
    target: `s${l.to}`,
    label: l.label,
    className: edgeClass(`s${l.from}`, `s${l.to}`),
    labelBgPadding: [4, 2] as [number, number],
  }));
  for (const gh of ghosts) {
    edges.push({ id: `e-${gh.id}`, source: `s${gh.from}`, target: gh.id, className: `ghost ${edgeClass(`s${gh.from}`, gh.id)}` });
  }

  // Ideas not chased: no outgoing link, and not where the trail ends up.
  const hasOut = new Set(trail.links.map((l) => l.from));
  for (const s of trail.steps) {
    if (hasOut.has(s.n) || s.kind === "now" || s.kind === "openThread") continue;
    const p = g.node(`s${s.n}`);
    const id = `x${s.n}`;
    nodes.push({ id, type: "stub", position: { x: p.x + NODE_W / 2 + STUB_GAP, y: p.y }, data: {}, selectable: false, focusable: false });
    edges.push({ id: `e-${id}`, source: `s${s.n}`, target: id, type: "straight", className: `stub ${edgeClass(`s${s.n}`, id)}` });
  }

  return { nodes, edges };
}
