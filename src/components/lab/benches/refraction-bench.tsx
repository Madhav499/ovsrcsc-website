'use client';

import { useId, useState } from 'react';
import { ArrowUpDown } from 'lucide-react';
import type { LocaleCode } from '@/lib/constants';
import { formatFixed } from '@/components/meridian/story/format';
import { MEDIA, criticalAngle, reflectance, refractionAngle, type Medium } from './optics';

export interface RefractionLabels {
  figure: string;
  incidence: string;
  upper: string;
  lower: string;
  swap: string;
  refracted: string;
  critical: string;
  noCritical: string;
  reflected: string;
  tir: string;
  tirNote: string;
  normal: string;
  note: string;
  media: Record<Medium, string>;
}

const MEDIUMS = Object.keys(MEDIA) as Medium[];
const W = 400;
const H = 300;
const O = { x: 200, y: 150 };
const RAY = 135;
/** Denser media are drawn darker, so the picture reads like the optics. */
const TINT: Record<Medium, string> = { air: '#f4f7f8', water: '#d5e6ee', glass: '#c3d6df', diamond: '#a9c1cd' };

const rad = (deg: number) => (deg * Math.PI) / 180;

function arc(from: number, to: number, r: number, down: boolean) {
  // Angles measured from the normal; positive = right of it.
  const sy = down ? 1 : -1;
  const p = (a: number) => `${O.x + r * Math.sin(rad(a))} ${O.y + sy * r * Math.cos(rad(a))}`;
  const sweep = (to > from) !== down ? 1 : 0;
  return `M ${p(from)} A ${r} ${r} 0 0 ${sweep} ${p(to)}`;
}

/**
 * Light crossing a flat boundary. Snell's law gives the refracted ray, the
 * Fresnel equations how much light is reflected, and beyond the critical
 * angle the light is totally internally reflected.
 */
export function RefractionBench({ labels, locale }: { labels: RefractionLabels; locale: LocaleCode }) {
  const id = useId();
  const [upper, setUpper] = useState<Medium>('air');
  const [lower, setLower] = useState<Medium>('water');
  const [angle, setAngle] = useState(40);

  const n1 = MEDIA[upper];
  const n2 = MEDIA[lower];
  const refracted = refractionAngle(n1, n2, angle);
  const critical = criticalAngle(n1, n2);
  const r = reflectance(n1, n2, angle);
  const num = (value: number, digits = 1) => formatFixed(value, locale, digits);

  const start = { x: O.x - RAY * Math.sin(rad(angle)), y: O.y - RAY * Math.cos(rad(angle)) };
  const reflectedEnd = { x: O.x + RAY * Math.sin(rad(angle)), y: O.y - RAY * Math.cos(rad(angle)) };
  const refractedEnd =
    refracted === null ? null : { x: O.x + RAY * Math.sin(rad(refracted)), y: O.y + RAY * Math.cos(rad(refracted)) };

  const summary =
    refracted === null
      ? `${labels.incidence} ${num(angle, 0)}°. ${labels.tir}.`
      : `${labels.incidence} ${num(angle, 0)}°, ${labels.refracted} ${num(refracted)}°, ${labels.reflected} ${num(r * 100, 0)}%.`;

  const MediumPicker = ({ value, onChange, legend }: { value: Medium; onChange: (m: Medium) => void; legend: string }) => (
    <fieldset>
      <legend className="mx-mono-label">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {MEDIUMS.map((medium) => (
          <button key={medium} type="button" aria-pressed={value === medium} onClick={() => onChange(medium)} className="mx-chip min-h-11">
            {labels.media[medium]}
            <span className="text-[0.75rem]">n = {num(MEDIA[medium], medium === 'air' ? 4 : 3)}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
      <figure className="lg:col-span-7">
        <div className="mx-plate relative overflow-hidden">
          <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={`${labels.figure}. ${labels.media[upper]} → ${labels.media[lower]}. ${summary}`}>
            <defs>
              <marker id={`${id}-arrow`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0 L10 5 L0 10 z" fill="var(--mx-mineral)" />
              </marker>
            </defs>
            <rect x="0" y="0" width={W} height={O.y} fill={TINT[upper]} />
            <rect x="0" y={O.y} width={W} height={H - O.y} fill={TINT[lower]} />
            <line x1="0" y1={O.y} x2={W} y2={O.y} stroke="var(--mx-ink-2)" strokeWidth="1.2" />
            <line x1={O.x} y1="12" x2={O.x} y2={H - 12} stroke="var(--mx-ink-3)" strokeWidth="1" strokeDasharray="4 5" />
            <text x={O.x + 6} y="24" className="fill-(--mx-ink-3) text-[11px]">{labels.normal}</text>
            <text x="14" y="26" className="fill-(--mx-ink-2) text-[13px] font-semibold">{labels.media[upper]} · n₁ = {num(n1, 3)}</text>
            <text x="14" y={H - 14} className="fill-(--mx-ink-2) text-[13px] font-semibold">{labels.media[lower]} · n₂ = {num(n2, 3)}</text>

            {/* Incident ray */}
            <line x1={start.x} y1={start.y} x2={O.x} y2={O.y} stroke="var(--mx-mineral)" strokeWidth="3" markerEnd={`url(#${id}-arrow)`} />
            <path d={arc(0, -angle, 42, false)} fill="none" stroke="var(--mx-brass-ink)" strokeWidth="1.2" />
            <text x={O.x - 34 * Math.sin(rad(angle / 2)) - 8} y={O.y - 52 * Math.cos(rad(angle / 2)) - 2} textAnchor="end" className="fill-(--mx-brass-ink) text-[12px] font-bold">θ₁</text>

            {/* Reflected ray: brightness follows the Fresnel reflectance */}
            <line
              x1={O.x}
              y1={O.y}
              x2={reflectedEnd.x}
              y2={reflectedEnd.y}
              stroke="var(--mx-mineral)"
              strokeWidth={refracted === null ? 3 : 2}
              strokeOpacity={Math.max(0.18, r)}
              strokeDasharray={refracted === null ? undefined : '6 4'}
              markerEnd={`url(#${id}-arrow)`}
            />

            {refractedEnd && refracted !== null ? (
              <>
                <line x1={O.x} y1={O.y} x2={refractedEnd.x} y2={refractedEnd.y} stroke="var(--mx-mineral)" strokeWidth="3" strokeOpacity={Math.max(0.35, 1 - r)} markerEnd={`url(#${id}-arrow)`} />
                {refracted > 0.5 ? <path d={arc(0, refracted, 48, true)} fill="none" stroke="var(--mx-brass-ink)" strokeWidth="1.2" /> : null}
                <text x={O.x + 56 * Math.sin(rad(refracted / 2)) + 6} y={O.y + 62 * Math.cos(rad(refracted / 2)) + 4} className="fill-(--mx-brass-ink) text-[12px] font-bold">θ₂</text>
              </>
            ) : (
              <text x={O.x + 12} y={O.y + 30} className="fill-(--mx-danger) text-[13px] font-bold">{labels.tir}</text>
            )}
            <circle cx={O.x} cy={O.y} r="3.5" fill="var(--mx-ink)" />
          </svg>
          <span aria-hidden="true" className="mx-ticks" />
        </div>
        <figcaption className="mt-3 text-[0.8125rem] text-(--mx-fg-3)">
          <span className="mx-mono-label mr-2 text-(--mx-accent)">{labels.figure}</span>
          n₁ sin θ₁ = n₂ sin θ₂
        </figcaption>
      </figure>

      <div className="grid gap-6 lg:col-span-5">
        <div>
          <div className="flex items-baseline justify-between gap-4">
            <label htmlFor={`${id}-angle`} className="font-semibold text-(--mx-fg)">{labels.incidence}</label>
            <output htmlFor={`${id}-angle`} className="mx-h4 text-(--mx-fg)">θ₁ = {num(angle, 0)}°</output>
          </div>
          <input
            id={`${id}-angle`}
            type="range"
            min={0}
            max={89}
            step={1}
            value={angle}
            aria-valuetext={`${num(angle, 0)}°`}
            onChange={(event) => setAngle(Number(event.target.value))}
            className="mt-2 h-11 w-full cursor-pointer accent-(--mx-mineral)"
          />
        </div>

        <MediumPicker legend={labels.upper} value={upper} onChange={setUpper} />
        <MediumPicker legend={labels.lower} value={lower} onChange={setLower} />
        <button
          type="button"
          onClick={() => {
            setUpper(lower);
            setLower(upper);
          }}
          className="mx-btn mx-btn-ghost mx-btn-sm justify-self-start"
        >
          <ArrowUpDown className="size-4" aria-hidden="true" />
          {labels.swap}
        </button>

        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-(--mx-radius-sm) border border-(--mx-line) bg-(--mx-line)" aria-live="polite">
          <div className="bg-(--mx-bg) p-4">
            <p className="mx-mono-label">{labels.refracted}</p>
            <p className="mx-numeric mt-2 text-[1.6rem] leading-none text-(--mx-fg)">
              {refracted === null ? '—' : `${num(refracted)}°`}
            </p>
          </div>
          <div className="bg-(--mx-bg) p-4">
            <p className="mx-mono-label">{labels.reflected}</p>
            <p className="mx-numeric mt-2 text-[1.6rem] leading-none text-(--mx-fg)">{num(r * 100, r < 0.1 ? 1 : 0)}%</p>
          </div>
          <div className="col-span-2 bg-(--mx-bg) p-4">
            <p className="mx-mono-label">{labels.critical}</p>
            <p className="mt-2 text-(--mx-fg)">
              {critical === null ? labels.noCritical : <span className="mx-numeric text-[1.25rem]">θc = {num(critical)}°</span>}
            </p>
            {refracted === null ? <p className="mt-2 text-[0.875rem] font-semibold text-(--mx-danger)">{labels.tirNote}</p> : null}
          </div>
        </div>
        <p className="text-[0.8125rem] leading-relaxed text-(--mx-fg-3)">{labels.note}</p>
      </div>
    </div>
  );
}
