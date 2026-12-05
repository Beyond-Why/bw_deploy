"use client";

import "@xyflow/react/dist/base.css";
import {
  Background,
  BackgroundVariant,
  Handle,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import type { Step, Trail } from "@/lib/trail";
import { buildGraph, kindLabel, NODE_W, resourceOf, stepIcon, stepTitle, type GhostNodeData, type StepNodeData } from "./trailGraph";
import styles from "./TrailCanvas.module.css";

export interface TrailCanvasProps {
  trail: Trail;
  slug: string;
  /** Steps with a <TrailStep n> (or aside) anchor in the story. */
  anchors: number[];
  /** Resource key → its /resources/<id> page. */
  resourceHrefs: Record<string, string>;
  /** Exploration slug → title, for an open thread's `next`. */
  titles: Record<string, string>;
  initialStep: number | null;
  onReadStory: (n: number) => void;
  /** The overlay asks the canvas first on Esc; true if it closed the details. */
  registerEscape: (fn: (() => boolean) | null) => void;
}

const hidden = { opacity: 0, pointerEvents: "none" as const };
/** The zoom a phone starts at when the fitted trail would be smaller. */
const PHONE_ZOOM = 0.8;

function StepNode({ data }: NodeProps<Node<StepNodeData>>) {
  const { step, kicker, title, icon, selected, dim, onSelect } = data;
  return (
    <div className={styles.node} data-kind={step.kind} data-selected={selected || undefined} data-dim={dim || undefined}>
      <Handle type="target" position={Position.Left} isConnectable={false} style={hidden} />
      <button
        type="button"
        className={styles.nodeButton}
        data-trail-node={step.n}
        aria-pressed={selected}
        onClick={() => onSelect(step.n)}
      >
        <span className={styles.kicker}>
          <Icon name={icon} size={13} />
          {kicker}
        </span>
        <span className={styles.title}>{title}</span>
      </button>
      <Handle type="source" position={Position.Right} isConnectable={false} style={hidden} />
    </div>
  );
}

function GhostNode({ data }: NodeProps<Node<GhostNodeData>>) {
  return (
    <div className={styles.ghost} data-trail-ghost data-dim={data.dim || undefined}>
      <Handle type="target" position={Position.Left} isConnectable={false} style={hidden} />
      <span className={styles.ghostKicker}>Unexplored · your turn</span>
      <span className={styles.ghostTitle}>{data.question ?? "Your turn"}</span>
      <a className={styles.ghostLink} href={data.href} target="_blank" rel="noopener noreferrer">
        Start this trail <Icon name="act-go" size={14} />
      </a>
    </div>
  );
}

function StubNode() {
  return (
    <div className={styles.stub}>
      <Handle type="target" position={Position.Left} isConnectable={false} style={hidden} />
    </div>
  );
}

const nodeTypes = { step: StepNode, ghost: GhostNode, stub: StubNode };

const isYouTube = (s: string) => /^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//.test(s);

/** The button that opens the step's source in a new tab, if it has one. */
function sourceAction(trail: Trail, step: Step, slug: string, resourceHrefs: Record<string, string>) {
  if (step.kind === "experiment") {
    const m = step.media?.[0];
    if (!m) return null;
    if (isYouTube(m)) return { label: "Watch on YouTube", href: m, icon: "src-video" as const };
    return { label: "Watch the clip", href: /^https?:/.test(m) ? m : `/explorations/${slug}/${m}`, icon: "src-video" as const };
  }
  const r = resourceOf(trail, step);
  if (!r) return null;
  if (r.key.startsWith("youtube:")) {
    const at = "at" in step && step.at ? `&t=${step.at}s` : "";
    return { label: "Watch on YouTube", href: `https://www.youtube.com/watch?v=${r.key.slice(8)}${at}`, icon: "src-video" as const };
  }
  if (r.type === "book") return { label: "Open the book", href: resourceHrefs[r.key], icon: "src-book" as const };
  const paper = r.url ?? (r.key.startsWith("doi:") ? `https://doi.org/${r.key.slice(4)}` : r.key.startsWith("arxiv:") ? `https://arxiv.org/abs/${r.key.slice(6)}` : null);
  if (r.type === "paper" && paper) return { label: "Read the paper", href: paper, icon: "src-paper" as const };
  if (r.url) return { label: "Open link", href: r.url, icon: "act-go" as const };
  return resourceHrefs[r.key] ? { label: "See the source", href: resourceHrefs[r.key], icon: "step-source" as const } : null;
}

function Section({ label, text }: { label: string; text?: string }) {
  if (!text) return null;
  return (
    <>
      <h3 className={styles.sectionLabel}>{label}</h3>
      <p className={styles.sectionText}>{text}</p>
    </>
  );
}

function Details({
  trail,
  step,
  slug,
  anchors,
  resourceHrefs,
  titles,
  phone,
  onClose,
  onReadStory,
}: {
  trail: Trail;
  step: Step;
  slug: string;
  anchors: number[];
  resourceHrefs: Record<string, string>;
  titles: Record<string, string>;
  phone: boolean;
  onClose: () => void;
  onReadStory: (n: number) => void;
}) {
  const r = resourceOf(trail, step);
  const action = sourceAction(trail, step, slug, resourceHrefs);
  const kicker = r && step.kind === "source" ? [`Step ${step.n}`, r.type, step.locator].filter(Boolean).join(" · ") : `Step ${step.n} · ${kindLabel(step)}`;
  const thumb = !phone && r?.key.startsWith("youtube:") ? r.thumbnail ?? `https://i.ytimg.com/vi/${r.key.slice(8)}/hqdefault.jpg` : null;

  return (
    <aside className={styles.details} aria-labelledby="trail-details-title" data-trail-details={step.n}>
      <div className={styles.detailsHead}>
        <span className={styles.detailsKicker}>
          <Icon name={stepIcon(trail, step)} size={14} />
          {kicker}
        </span>
        <button type="button" className={styles.iconButton} onClick={onClose} aria-label="Close the step details">
          <Icon name="act-close" size={18} />
        </button>
      </div>
      {thumb && action && (
        <a className={styles.preview} href={action.href} target="_blank" rel="noopener noreferrer" aria-label={`${action.label}: ${r?.title}`}>
          <Image src={thumb} alt="" fill sizes="290px" />
          <span className={styles.play} aria-hidden="true">
            <Icon name="src-video" size={34} />
          </span>
        </a>
      )}
      <h2 id="trail-details-title" className={styles.detailsTitle}>
        {stepTitle(trail, step)}
      </h2>
      {step.kind === "source" && (
        <>
          <Section label="What I took" text={step.took} />
          <Section label="Where it led" text={step.led} />
        </>
      )}
      {step.kind === "deadEnd" && (
        <>
          <Section label="Why it failed" text={step.why} />
          <Section label="Where it led" text={step.led} />
        </>
      )}
      {step.kind === "experiment" && (
        <>
          <Section label="Tried" text={step.tried} />
          <Section label="Saw" text={step.saw} />
        </>
      )}
      {step.kind === "openThread" && step.next && titles[step.next] && (
        <Section label="Where it went" text={titles[step.next]} />
      )}
      <div className={styles.actions}>
        {action && (
          <a className={styles.primary} href={action.href} target="_blank" rel="noopener noreferrer" data-trail-source>
            <Icon name={action.icon} size={16} />
            {action.label}
          </a>
        )}
        {step.kind === "openThread" && step.next && titles[step.next] && (
          <a className={styles.secondary} href={`/${step.next}`}>
            Read where it went <Icon name="act-go" size={15} />
          </a>
        )}
        {anchors.includes(step.n) && (
          <button type="button" className={styles.secondary} onClick={() => onReadStory(step.n)} data-trail-read-story>
            Read this part of the story <Icon name="act-go" size={15} />
          </button>
        )}
      </div>
    </aside>
  );
}

function usePhone() {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const set = () => setPhone(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  return phone;
}

function Canvas({ trail, slug, anchors, resourceHrefs, titles, initialStep, onReadStory, registerEscape }: TrailCanvasProps) {
  const [selected, setSelected] = useState<number | null>(initialStep);
  const [hint, setHint] = useState(true);
  const phone = usePhone();
  const flow = useReactFlow();
  const wrap = useRef<HTMLDivElement>(null);

  const select = useCallback((n: number) => {
    setHint(false);
    setSelected((cur) => (cur === n ? null : n));
  }, []);
  const { nodes, edges } = useMemo(() => buildGraph(trail, selected, select), [trail, selected, select]);
  const step = selected === null ? null : trail.steps.find((s) => s.n === selected) ?? null;

  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  useEffect(() => {
    registerEscape(() => {
      if (selectedRef.current === null) return false;
      selectedRef.current = null;
      setSelected(null);
      return true;
    });
    return () => registerEscape(null);
  }, [registerEscape]);

  // #trail-step-N: centre that node once the canvas has its size. On a
  // phone the whole trail fitted is too small to read: start on the
  // question at a readable zoom instead.
  const centred = useRef(false);
  const onInit = useCallback(() => {
    if (centred.current) return;
    centred.current = true;
    const narrow = window.matchMedia("(max-width: 767px)").matches;
    const target = initialStep ?? (narrow && flow.getZoom() < PHONE_ZOOM ? 1 : null);
    const n = target === null ? null : nodes.find((x) => x.id === `s${target}`);
    if (!n) return;
    const h = typeof n.style?.minHeight === "number" ? n.style.minHeight : 80;
    const cy = n.position.y + h / 2;
    if (initialStep === null) {
      const zoom = PHONE_ZOOM;
      void flow.setViewport({ x: 16 - n.position.x * zoom, y: (wrap.current?.clientHeight ?? 600) / 2 - cy * zoom, zoom });
    } else {
      void flow.setCenter(n.position.x + NODE_W / 2, cy, { zoom: Math.max(flow.getZoom(), narrow ? PHONE_ZOOM : 1) });
    }
  }, [flow, initialStep, nodes]);

  // A focused node off screen: bring it into view (Tab moves in trail order).
  const onFocus = useCallback(
    (e: React.FocusEvent) => {
      const id = (e.target as HTMLElement).closest(".react-flow__node")?.getAttribute("data-id");
      const n = id ? nodes.find((x) => x.id === id) : null;
      const box = wrap.current?.getBoundingClientRect();
      const r = (e.target as HTMLElement).getBoundingClientRect();
      if (wrap.current) {
        wrap.current.querySelector(".react-flow")?.scrollTo(0, 0);
      }
      if (n && box && (r.left < box.left || r.right > box.right || r.top < box.top || r.bottom > box.bottom)) {
        void flow.setCenter(n.position.x + NODE_W / 2, n.position.y + 40, { zoom: flow.getZoom(), duration: 200 });
      }
    },
    [flow, nodes],
  );

  return (
    <div ref={wrap} className={styles.canvas} onFocus={onFocus} data-trail-canvas>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: phone ? "6%" : "9%" }}
        onInit={onInit}
        minZoom={0.2}
        maxZoom={2}
        nodesDraggable={false}
        nodesConnectable={false}
        nodesFocusable={false}
        edgesFocusable={false}
        elementsSelectable={false}
        onMoveStart={() => setHint(false)}
        onPaneClick={() => setSelected(null)}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="rgba(232, 224, 214, 0.08)" />
        <Panel position="bottom-left" className={styles.controls}>
          <button type="button" className={styles.control} onClick={() => void flow.zoomIn({ duration: 150 })} aria-label="Zoom in">
            <Icon name="act-plus" size={16} />
          </button>
          <button type="button" className={styles.control} onClick={() => void flow.zoomOut({ duration: 150 })} aria-label="Zoom out">
            <Icon name="act-minus" size={16} />
          </button>
          <button type="button" className={styles.control} onClick={() => void flow.fitView({ padding: phone ? "6%" : "9%", duration: 200 })} aria-label="Fit the trail to the screen">
            <Icon name="act-fit" size={16} />
          </button>
        </Panel>
        <Panel position="bottom-center" className={styles.hint} data-hidden={!hint || undefined} aria-hidden={!hint}>
          {phone ? "Drag to move · pinch to zoom · tap a step" : "Drag to move · scroll to zoom · click a step"}
        </Panel>
      </ReactFlow>
      {step && (
        <Details
          trail={trail}
          step={step}
          slug={slug}
          anchors={anchors}
          resourceHrefs={resourceHrefs}
          titles={titles}
          phone={phone}
          onClose={() => setSelected(null)}
          onReadStory={onReadStory}
        />
      )}
    </div>
  );
}

/** The research trail as a React Flow canvas. Loaded only with next/dynamic. */
export function TrailCanvas(props: TrailCanvasProps) {
  return (
    <ReactFlowProvider>
      <Canvas {...props} />
    </ReactFlowProvider>
  );
}

export default TrailCanvas;
