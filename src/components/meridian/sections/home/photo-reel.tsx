'use client';

import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { useReducedMotionAfterHydration } from '@/components/meridian/motion/reveal';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { mediaUrl } from '@/lib/media';
import { cn } from '@/lib/utils';

export interface ReelSlideData {
  id: string;
  storageKey: string;
  alt: string;
  caption: string | null;
  kind: 'event' | 'album';
  title: string;
  summary: string;
  /** Pre-formatted "category · date" line (server side, in the visitor's language). */
  kicker: string;
  /** "Upcoming" / "On now" / "Featured" — only when true for the record. */
  badge: string | null;
  href: string;
}

export interface ReelLabels {
  region: string;
  prev: string;
  next: string;
  pause: string;
  play: string;
  show: string;
  of: string;
  openEvent: string;
  openAlbum: string;
}

/** Time each photograph stays before the next one (also after any manual change). */
const DURATION = 5000;
/** Longest frame counted toward the countdown, so a backgrounded tab never skips a photo on return. */
const MAX_FRAME_MS = 100;
const SWIPE_PX = 48;
/** Slots on the stage: the active photograph and three previews of what comes next. */
const SLOTS = 4;

const SLOT_CLASS = [
  'w-[84%] h-full sm:w-[64%] lg:w-[61%]',
  'w-[30%] h-[68%] sm:w-[22%] sm:h-[70%] lg:w-[21%] lg:h-[66%]',
  'w-[22%] h-[50%] sm:w-[15%] sm:h-[52%] lg:w-[14%] lg:h-[48%]',
  'w-[16%] h-[38%] sm:w-[12%] sm:h-[40%] lg:w-[11%] lg:h-[36%]',
];

const ease = [0.19, 1, 0.22, 1] as const;
const STAGE_SIZES = '(min-width: 1024px) 40vw, (min-width: 640px) 62vw, 80vw';

/**
 * The homepage's opening photographs: a horizontal reel of real activity
 * photos from the CMS. The active photograph is large; the next ones wait
 * beside it in smaller frames and move along as the reel advances.
 *
 * Autoplay advances every 5 s, forever, looping from the last photo to the
 * first. One requestAnimationFrame loop is the only timer. It pauses while a
 * mouse pointer is over the reel, while the visitor is pressing or dragging
 * it, while a control has keyboard focus, when the tab is hidden or the reel
 * is off-screen, and while the visitor has chosen Pause; it resumes as soon as
 * those end. Under reduced motion it does not start on its own (Play is
 * offered). Every change of photo — automatic or manual — restarts the 5 s
 * countdown from the photo now shown.
 */
export function PhotoReel({ slides, labels, numbers }: { slides: ReelSlideData[]; labels: ReelLabels; numbers: string[] }) {
  const id = useId();
  const reduce = useReducedMotionAfterHydration();
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [pressing, setPressing] = useState(false);
  const [focused, setFocused] = useState(false);
  const [announce, setAnnounce] = useState(false);
  const [direction, setDirection] = useState<1 | -1>(1);

  const root = useRef<HTMLElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const elapsed = useRef(0);
  const visible = useRef(true);
  const drag = useRef<{ x: number; y: number; id: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  // Reduced motion: never start on its own.
  useEffect(() => {
    if (reduce) setPlaying(false);
  }, [reduce]);

  const go = useCallback(
    (next: number, manual: boolean) => {
      if (count < 2) return;
      const target = ((next % count) + count) % count;
      setDirection(next >= index ? 1 : -1);
      setIndex(target);
      // Restart the countdown from the newly selected photo.
      elapsed.current = 0;
      if (manual) setAnnounce(true);
    },
    [count, index],
  );

  // Off-screen reels do not advance.
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      visible.current = entry.isIntersecting;
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const paused = !playing || hovered || pressing || focused;

  useEffect(() => {
    if (count < 2) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(MAX_FRAME_MS, now - last);
      last = now;
      if (visible.current && !document.hidden) elapsed.current += dt;
      if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, elapsed.current / DURATION)})`;
      if (elapsed.current >= DURATION) {
        elapsed.current = 0;
        setAnnounce(false);
        setDirection(1);
        setIndex((current) => (current + 1) % count);
      }
    };
    // While paused there is no loop at all; the countdown keeps its progress
    // and continues from there when the pause ends.
    if (paused) {
      if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, elapsed.current / DURATION)})`;
      return;
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [paused, count]);

  const onKeyDown = (event: KeyboardEvent) => {
    // Using the keyboard inside the reel counts as keyboard focus, even when
    // focus first arrived by a mouse click (no new focus event fires then).
    if (event.key !== 'Escape') setFocused(true);
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      go(index + 1, true);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      go(index - 1, true);
    }
  };

  // Swipe (touch) and drag (mouse): a horizontal movement of 48 px changes the photo.
  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    drag.current = { x: event.clientX, y: event.clientY, id: event.pointerId, moved: false };
    setPressing(true);
  };
  const onPointerMove = (event: PointerEvent) => {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    if (!start.moved && Math.abs(event.clientX - start.x) > 8 && Math.abs(event.clientX - start.x) > Math.abs(event.clientY - start.y)) {
      start.moved = true;
      // Once it is a drag, keep receiving the pointer even beyond the stage's edge.
      // (Not on pointerdown: a plain click must still reach the photo's link.)
      (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    }
  };
  const onPointerUp = (event: PointerEvent) => {
    const start = drag.current;
    drag.current = null;
    setPressing(false);
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    if (start.moved && Math.abs(dx) >= SWIPE_PX) {
      suppressClick.current = true;
      go(index + (dx < 0 ? 1 : -1), true);
    } else if (start.moved) {
      suppressClick.current = true;
    }
  };
  const onClickCapture = (event: React.MouseEvent) => {
    if (suppressClick.current) {
      event.preventDefault();
      event.stopPropagation();
      suppressClick.current = false;
    }
  };

  if (count === 0) return null;
  const active = slides[index];
  const onStage = Array.from({ length: Math.min(SLOTS, count) }, (_, offset) => slides[(index + offset) % count]);

  return (
    <section
      ref={root}
      aria-roledescription="carousel"
      aria-label={labels.region}
      className="relative"
      onKeyDown={onKeyDown}
      // Hover means a real mouse pointer: taps on touch screens fire no matching
      // "leave", which used to stop the reel for good.
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={(event) => event.pointerType === 'mouse' && setHovered(false)}
      // Only keyboard focus pauses: a mouse click leaves focus on the button
      // and must not keep the reel stopped after the pointer has gone.
      onFocus={(event) => setFocused((event.target as HTMLElement).matches(':focus-visible'))}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      {/* Stage: the photographs, moving horizontally */}
      <div
        className="relative h-[min(56vw,25rem)] touch-pan-y select-none overflow-hidden sm:h-[min(52vw,30rem)] lg:h-[clamp(22rem,calc(100svh-var(--mx-header-h)-15.5rem),36rem)]"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          drag.current = null;
          setPressing(false);
        }}
        onClickCapture={onClickCapture}
      >
        {/*
          The frames never change size (no layout shift); photographs travel
          through them horizontally with transforms only, in a short cascade
          from the large frame to the smallest.
        */}
        <ul className="flex h-full items-end gap-2.5 sm:gap-3.5">
          {onStage.map((slide, slot) => (
            <li
              key={slot}
              aria-roledescription={slot === 0 ? 'slide' : undefined}
              aria-label={slot === 0 ? `${numbers[index]} ${labels.of} ${numbers[count - 1]}` : undefined}
              aria-hidden={slot === 0 ? undefined : true}
              className={cn('relative shrink-0 overflow-hidden rounded-(--mx-radius-sm) bg-(--mx-stone)', SLOT_CLASS[slot])}
            >
              <AnimatePresence initial={false} custom={direction}>
                <motion.div
                  key={slide.id}
                  custom={direction}
                  variants={{
                    enter: (dir: number) => ({ x: `${dir * 55}%`, opacity: 0 }),
                    center: { x: '0%', opacity: 1 },
                    exit: (dir: number) => ({ x: `${dir * -40}%`, opacity: 0 }),
                  }}
                  initial={reduce ? false : 'enter'}
                  animate="center"
                  exit={reduce ? undefined : 'exit'}
                  transition={reduce ? { duration: 0 } : { duration: 0.8, ease, delay: slot * 0.07 }}
                  className="absolute inset-0"
                >
                  {slot === 0 ? (
                    <Link href={slide.href} className="group absolute inset-0 block" draggable={false}>
                      <Image
                        src={mediaUrl(slide.storageKey)}
                        alt={slide.alt}
                        fill
                        draggable={false}
                        priority={index === 0}
                        sizes={STAGE_SIZES}
                        className="object-cover transition-transform duration-700 ease-(--mx-ease-out) motion-safe:group-hover:scale-[1.025]"
                      />
                      {slide.badge ? (
                        <span className="mx-mono-label absolute left-3 top-3 rounded-(--mx-radius-xs) bg-(--mx-charcoal) px-2 py-1 text-(--mx-ivory)">{slide.badge}</span>
                      ) : null}
                    </Link>
                  ) : (
                    // Previews are part of the sequence: tapping one brings it forward.
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => go(index + slot, true)}
                      className="absolute inset-0 block cursor-pointer"
                      aria-label={`${labels.show} ${numbers[(index + slot) % count]}`}
                    >
                      <Image
                        src={mediaUrl(slide.storageKey)}
                        alt=""
                        fill
                        draggable={false}
                        // Same rendition as the large frame: when this photo moves forward it is already loaded.
                        sizes={STAGE_SIZES}
                        className="object-cover opacity-90 saturate-[0.85] transition-[opacity,filter] duration-500 hover:opacity-100 hover:saturate-100"
                      />
                    </button>
                  )}
                </motion.div>
              </AnimatePresence>
            </li>
          ))}
        </ul>
      </div>

      {/* What the photograph shows */}
      <div className="mt-5 grid gap-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-start md:gap-8">
        <div
          className="min-h-[8.5rem] min-w-0 sm:min-h-[7.5rem]"
          id={`${id}-info`}
          // Announce only changes the visitor asked for, never autoplay ones (WAI carousel pattern).
          aria-live={announce ? 'polite' : 'off'}
          aria-atomic="true"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active.id}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -6, transition: { duration: 0.2 } }}
              transition={{ duration: 0.45, ease }}
            >
              <p className="mx-mono-label flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-(--mx-accent)">{numbers[index]} / {numbers[count - 1]}</span>
                {active.kicker ? <span>{active.kicker}</span> : null}
              </p>
              <h2 className="mx-h3 mt-2 line-clamp-2 text-balance">
                <Link href={active.href} className="hover:underline hover:decoration-(--mx-mark) hover:decoration-1 hover:underline-offset-[0.18em]">
                  {active.title}
                </Link>
              </h2>
              {active.caption || active.summary ? (
                <p className="mt-2 line-clamp-2 max-w-2xl text-[0.9375rem] leading-relaxed text-(--mx-fg-2)">{active.caption || active.summary}</p>
              ) : null}
              <Link href={active.href} className="mt-2 inline-flex min-h-11 items-center gap-2 text-[0.9375rem] font-semibold text-(--mx-accent)">
                {active.kind === 'event' ? labels.openEvent : labels.openAlbum}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </motion.div>
          </AnimatePresence>
        </div>

        {count > 1 ? (
          <div className="flex items-center gap-2 md:pt-1" role="group" aria-label={labels.region}>
            <button type="button" onClick={() => go(index - 1, true)} className="mx-icon-btn size-11" aria-label={labels.prev} aria-controls={`${id}-info`}>
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying((value) => !value);
              }}
              className="mx-icon-btn size-11"
              aria-label={playing ? labels.pause : labels.play}
              aria-pressed={!playing}
            >
              {playing ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
            </button>
            <button type="button" onClick={() => go(index + 1, true)} className="mx-icon-btn size-11" aria-label={labels.next} aria-controls={`${id}-info`}>
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      {/* Every photograph can be chosen directly; the active one shows the time left */}
      {count > 1 ? (
        <ol className="mt-3 flex gap-1" aria-label={labels.region}>
          {slides.map((slide, position) => (
            <li key={slide.id} className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => go(position, true)}
                aria-current={position === index ? 'true' : undefined}
                aria-label={`${labels.show} ${numbers[position]} ${labels.of} ${numbers[count - 1]}: ${slide.title}`}
                className="group flex h-6 w-full items-center pointer-coarse:h-11"
              >
                <span className="relative block h-[3px] w-full overflow-hidden rounded-full bg-(--mx-line-strong) transition-colors group-hover:bg-(--mx-fg-3)">
                  {position === index ? (
                    <span ref={bar} className="absolute inset-0 origin-left scale-x-0 bg-(--mx-mineral)" />
                  ) : null}
                </span>
              </button>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
