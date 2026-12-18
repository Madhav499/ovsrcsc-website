'use client';

import { useReducedMotionAfterHydration } from '@/components/meridian/motion/reveal';
import { useEffect, useId, useRef, useState } from 'react';
import type { LocaleCode } from '@/lib/constants';
import { formatFixed } from '@/components/meridian/story/format';

export interface OhmLabels {
  figure: string;
  graph: string;
  voltage: string;
  resistance: string;
  current: string;
  power: string;
  overheat: string;
  note: string;
  battery: string;
  resistor: string;
  ammeter: string;
}

/** Standard (E6-series) resistor values in ohms. */
export const RESISTORS = [10, 22, 47, 100, 220, 470] as const;
const V_MAX = 12;
const I_MAX = V_MAX / RESISTORS[0];
/** A common carbon-film resistor is rated for ¼ W. */
const RATING_W = 0.25;

// Circuit loop (clockwise from the battery's + terminal, top-left).
const LOOP = 'M 60 60 L 340 60 L 340 200 L 60 200 Z';
const LOOP_LENGTH = 2 * (280 + 140);
const DOTS = 14;

/**
 * Ohm's law, I = V / R, on a battery–resistor–ammeter loop. Dots show
 * conventional current (from + round to −) moving at a speed proportional to
 * the current — a picture of how much charge flows, not of electron speed.
 */
export function OhmBench({ labels, locale }: { labels: OhmLabels; locale: LocaleCode }) {
  const id = useId();
  const reduce = useReducedMotionAfterHydration();
  const [voltage, setVoltage] = useState(6);
  const [rIndex, setRIndex] = useState(3);
  const resistance = RESISTORS[rIndex];
  const current = voltage / resistance;
  const power = voltage * current;
  const num = (value: number, digits = 2) => formatFixed(value, locale, digits);
  const currentText = current < 1 ? `${num(current * 1000, current < 0.1 ? 1 : 0)} mA` : `${num(current, 2)} A`;

  const path = useRef<SVGPathElement>(null);
  const dots = useRef<Array<SVGCircleElement | null>>([]);
  const speed = useRef(0);
  speed.current = (current / I_MAX) * 220; // px per second along the loop

  useEffect(() => {
    const loop = path.current;
    if (!loop) return;
    const place = (offset: number) => {
      dots.current.forEach((dot, i) => {
        if (!dot) return;
        const at = (offset + (i * LOOP_LENGTH) / DOTS) % LOOP_LENGTH;
        const point = loop.getPointAtLength(at);
        dot.setAttribute('cx', String(point.x));
        dot.setAttribute('cy', String(point.y));
      });
    };
    place(0);
    if (reduce) return;
    let frame = 0;
    let offset = 0;
    let last = performance.now();
    const tick = (now: number) => {
      offset = (offset + ((now - last) / 1000) * speed.current) % LOOP_LENGTH;
      last = now;
      place(offset);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduce]);

  // I–V graph: 0–12 V across, 0–1.2 A up.
  const G = { x: 40, y: 16, w: 300, h: 170 };
  const gx = (v: number) => G.x + (v / V_MAX) * G.w;
  const gy = (i: number) => G.y + G.h - (i / I_MAX) * G.h;

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
      <div className="grid gap-6 lg:col-span-7">
        <figure>
          <div className="mx-plate relative overflow-hidden bg-(--mx-paper)">
            <svg viewBox="0 0 400 250" className="block w-full" role="img" aria-label={`${labels.figure}: ${num(voltage, 1)} V, ${resistance} Ω, ${currentText}.`}>
              <path ref={path} d={LOOP} fill="none" stroke="var(--mx-ink)" strokeWidth="2.5" />
              {/* Battery (left side): long plate = +, short plate = − */}
              <rect x="44" y="120" width="32" height="12" fill="var(--mx-paper)" />
              <line x1="42" y1="118" x2="78" y2="118" stroke="var(--mx-ink)" strokeWidth="3" />
              <line x1="50" y1="134" x2="70" y2="134" stroke="var(--mx-ink)" strokeWidth="6" />
              <text x="86" y="122" className="fill-(--mx-ink) text-[14px] font-bold">+</text>
              <text x="86" y="142" className="fill-(--mx-ink) text-[16px] font-bold">−</text>
              <text x="20" y="232" className="fill-(--mx-ink-2) text-[13px]">{labels.battery} · {num(voltage, 1)} V</text>
              {/* Resistor (top) */}
              <rect x="160" y="48" width="80" height="24" rx="2" fill="var(--mx-stone)" stroke="var(--mx-ink)" strokeWidth="2" />
              <text x="200" y="40" textAnchor="middle" className="fill-(--mx-ink-2) text-[13px]">{labels.resistor} · {resistance} Ω</text>
              {/* Ammeter (right) */}
              <circle cx="340" cy="130" r="20" fill="var(--mx-paper)" stroke="var(--mx-ink)" strokeWidth="2" />
              <text x="340" y="135" textAnchor="middle" className="fill-(--mx-ink) text-[14px] font-bold">A</text>
              <text x="380" y="232" textAnchor="end" className="fill-(--mx-ink-2) text-[13px]">{labels.ammeter} · {currentText}</text>
              {Array.from({ length: DOTS }, (_, i) => (
                <circle
                  key={i}
                  ref={(node) => {
                    dots.current[i] = node;
                  }}
                  r="3.2"
                  fill="var(--mx-brass)"
                  cx="60"
                  cy="60"
                />
              ))}
            </svg>
            <span aria-hidden="true" className="mx-ticks" />
          </div>
          <figcaption className="mt-3 text-[0.8125rem] text-(--mx-fg-3)">
            <span className="mx-mono-label mr-2 text-(--mx-accent)">{labels.figure}</span>I = V / R
          </figcaption>
        </figure>

        <figure>
          <svg viewBox="0 0 360 214" className="block w-full max-w-xl" role="img" aria-label={labels.graph}>
            <rect x={G.x} y={G.y} width={G.w} height={G.h} fill="none" stroke="var(--mx-line-strong)" />
            {[0, 3, 6, 9, 12].map((v) => (
              <g key={v}>
                <line x1={gx(v)} y1={G.y + G.h} x2={gx(v)} y2={G.y + G.h + 4} stroke="var(--mx-fg-3)" />
                <text x={gx(v)} y={G.y + G.h + 16} textAnchor="middle" className="fill-(--mx-fg-3) text-[12px]">{v} V</text>
              </g>
            ))}
            {[0, 0.4, 0.8, 1.2].map((i) => (
              <text key={i} x={G.x - 6} y={gy(i) + 3} textAnchor="end" className="fill-(--mx-fg-3) text-[12px]">{num(i, 1)} A</text>
            ))}
            {RESISTORS.map((value, index) => (
              <line
                key={value}
                x1={gx(0)}
                y1={gy(0)}
                x2={gx(V_MAX)}
                y2={gy(V_MAX / value)}
                stroke={index === rIndex ? 'var(--mx-mineral)' : 'var(--mx-fg-3)'}
                strokeWidth={index === rIndex ? 2.5 : 1}
                strokeOpacity={index === rIndex ? 1 : 0.35}
              />
            ))}
            <circle cx={gx(voltage)} cy={gy(current)} r="5" fill="var(--mx-brass)" stroke="var(--mx-ink)" strokeWidth="1.5" />
            <text x={G.x + G.w} y={G.y + G.h + 30} textAnchor="end" className="fill-(--mx-fg-2) text-[12px]">{labels.graph}</text>
          </svg>
        </figure>
      </div>

      <div className="grid gap-6 lg:col-span-5">
        <div>
          <div className="flex items-baseline justify-between gap-4">
            <label htmlFor={`${id}-v`} className="font-semibold text-(--mx-fg)">{labels.voltage}</label>
            <output htmlFor={`${id}-v`} className="mx-h4 text-(--mx-fg)">{num(voltage, 1)} V</output>
          </div>
          <input
            id={`${id}-v`}
            type="range"
            min={0}
            max={V_MAX}
            step={0.5}
            value={voltage}
            aria-valuetext={`${num(voltage, 1)} V`}
            onChange={(event) => setVoltage(Number(event.target.value))}
            className="mt-2 h-11 w-full cursor-pointer accent-(--mx-mineral)"
          />
        </div>
        <fieldset>
          <legend className="font-semibold text-(--mx-fg)">{labels.resistance}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {RESISTORS.map((value, index) => (
              <button key={value} type="button" aria-pressed={index === rIndex} onClick={() => setRIndex(index)} className="mx-chip min-h-11 min-w-16 justify-center">
                {value} Ω
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-(--mx-radius-sm) border border-(--mx-line) bg-(--mx-line)" aria-live="polite">
          <div className="bg-(--mx-bg) p-4">
            <p className="mx-mono-label">{labels.current}</p>
            <p className="mx-numeric mt-2 text-[1.6rem] leading-none text-(--mx-fg)">{currentText}</p>
          </div>
          <div className="bg-(--mx-bg) p-4">
            <p className="mx-mono-label">{labels.power}</p>
            <p className="mx-numeric mt-2 text-[1.6rem] leading-none text-(--mx-fg)">{num(power, power < 1 ? 3 : 2)} W</p>
          </div>
          {power > RATING_W ? (
            <p className="col-span-2 bg-(--mx-bg) p-4 text-[0.875rem] font-semibold text-(--mx-danger)" role="status">
              {labels.overheat}
            </p>
          ) : null}
        </div>
        <p className="text-[0.8125rem] leading-relaxed text-(--mx-fg-3)">{labels.note}</p>
      </div>
    </div>
  );
}
