'use client';

import { useReducedMotionAfterHydration } from '@/components/meridian/motion/reveal';
import { Pause, Play } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

const RATIOS = [
  [1, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [3, 5],
] as const;

const SIZE = 320;
const AMP = 128;
const SAMPLES = 720;

/** x = A·sin(a·t + δ), y = A·sin(b·t), t ∈ [0, 2π) — the closed figure for integer a:b. */
function figurePath(a: number, b: number, phase: number) {
  let d = '';
  for (let i = 0; i <= SAMPLES; i += 1) {
    const t = (i / SAMPLES) * Math.PI * 2;
    const x = SIZE / 2 + AMP * Math.sin(a * t + phase);
    const y = SIZE / 2 - AMP * Math.sin(b * t);
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

export interface ScopeLabels {
  figure: string;
  caption: string;
  ratio: string;
  pause: string;
  play: string;
}

/**
 * The lab's opening instrument: an oscilloscope tracing a Lissajous figure.
 * The phase drifts slowly (as on a real scope when the two frequencies are
 * almost, but not exactly, in ratio); visitors choose the ratio. Static under
 * reduced motion and while off-screen.
 */
export function LissajousScope({ labels }: { labels: ScopeLabels }) {
  const id = useId();
  const reduce = useReducedMotionAfterHydration();
  const [ratio, setRatio] = useState(2);
  const [running, setRunning] = useState(true);
  const trace = useRef<SVGPathElement>(null);
  const glow = useRef<SVGPathElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const phase = useRef(Math.PI / 4);
  const visible = useRef(true);
  const [a, b] = RATIOS[ratio];

  useEffect(() => {
    const draw = () => {
      const d = figurePath(a, b, phase.current);
      trace.current?.setAttribute('d', d);
      glow.current?.setAttribute('d', d);
    };
    draw();
    if (reduce || !running) return;
    const element = box.current;
    const observer = element
      ? new IntersectionObserver(([entry]) => {
          visible.current = entry.isIntersecting;
        })
      : null;
    if (element) observer?.observe(element);
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible.current) return;
      phase.current = (phase.current + dt * 0.35) % (Math.PI * 2);
      draw();
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [a, b, reduce, running]);

  return (
    <figure className="lab-scope" ref={box}>
      <div className="lab-scope-screen">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-labelledby={`${id}-cap`} className="block size-full">
          {Array.from({ length: 9 }, (_, i) => (
            <g key={i} className="lab-scope-grid">
              <line x1={(i * SIZE) / 8} y1="0" x2={(i * SIZE) / 8} y2={SIZE} />
              <line x1="0" y1={(i * SIZE) / 8} x2={SIZE} y2={(i * SIZE) / 8} />
            </g>
          ))}
          <line className="lab-scope-axis" x1={SIZE / 2} y1="0" x2={SIZE / 2} y2={SIZE} />
          <line className="lab-scope-axis" x1="0" y1={SIZE / 2} x2={SIZE} y2={SIZE / 2} />
          <path ref={glow} className="lab-scope-glow" d={figurePath(a, b, phase.current)} />
          <path ref={trace} className="lab-scope-trace" d={figurePath(a, b, phase.current)} />
        </svg>
        <p className="lab-scope-readout" aria-hidden="true">
          f<sub>x</sub> : f<sub>y</sub> = {a} : {b}
        </p>
      </div>
      <figcaption id={`${id}-cap`} className="mt-4">
        <span className="lab-label text-(--lab-signal)">{labels.figure}</span>
        <span className="mt-1.5 block text-[0.875rem] leading-relaxed text-(--lab-fg-2)">{labels.caption}</span>
      </figcaption>
      <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label={labels.ratio}>
        {RATIOS.map(([x, y], index) => (
          <button key={`${x}:${y}`} type="button" aria-pressed={index === ratio} onClick={() => setRatio(index)} className="lab-chip">
            {x}:{y}
          </button>
        ))}
        {!reduce ? (
          <button type="button" onClick={() => setRunning((value) => !value)} className="lab-chip" aria-label={running ? labels.pause : labels.play}>
            {running ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
          </button>
        ) : null}
      </div>
    </figure>
  );
}
