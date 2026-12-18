'use client';

import { motion, MotionConfig, useReducedMotion, type Variants } from 'framer-motion';
import { useEffect, useState, type ReactNode } from 'react';

const EASE_OUT = [0.19, 1, 0.22, 1] as const;

/**
 * The visitor's reduced-motion preference, but `false` during the hydration
 * render: the server cannot know it, so the first client render must match the
 * server HTML. The real value takes effect right after hydration.
 */
export function useReducedMotionAfterHydration(): boolean {
  const reduce = useReducedMotion();
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated && Boolean(reduce);
}

/** Site-wide motion settings: honours the visitor's reduced-motion preference. */
export function MeridianMotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** `delay` is null under reduced motion: the content appears at once, without movement. */
const timing = (delay: number | null, duration: number) =>
  delay === null ? { duration: 0 } : { duration, ease: EASE_OUT, delay };

const VARIANTS: Record<'up' | 'fade' | 'mask', Variants> = {
  up: {
    hidden: { opacity: 0, y: 32 },
    visible: (delay: number | null) => ({ opacity: 1, y: 0, transition: timing(delay, 0.9) }),
  },
  fade: {
    hidden: { opacity: 0 },
    visible: (delay: number | null) => ({ opacity: 1, transition: timing(delay, 1.1) }),
  },
  mask: {
    hidden: { clipPath: 'inset(12% 0% 12% 0%)', opacity: 0.4 },
    visible: (delay: number | null) => ({ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, transition: timing(delay, 1.3) }),
  },
};

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  variant?: keyof typeof VARIANTS;
  as?: 'div' | 'li' | 'article' | 'figure' | 'section';
}

/** Scroll-triggered entrance for below-the-fold content. Plays once. */
export function Reveal({ children, className, delay = 0, variant = 'up', as = 'div' }: RevealProps) {
  const Component = motion[as];
  // The first render always matches the server HTML (no hydration mismatch);
  // under reduced motion the entrance is instant instead of animated.
  const reduce = useReducedMotionAfterHydration();
  return (
    <Component
      data-mx-reveal=""
      className={className}
      variants={VARIANTS[variant]}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      custom={reduce ? null : delay}
    >
      {children}
    </Component>
  );
}

/** Parent that staggers its `StaggerItem` children as they scroll into view. */
export function Stagger({
  children,
  className,
  gap = 0.08,
  as = 'div',
}: {
  children: ReactNode;
  className?: string;
  gap?: number;
  as?: 'div' | 'ul' | 'ol';
}) {
  const Component = motion[as];
  const reduce = useReducedMotionAfterHydration();
  return (
    <Component
      data-mx-reveal=""
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '0px 0px -10% 0px' }}
      variants={{ hidden: {}, visible: { transition: { staggerChildren: reduce ? 0 : gap } } }}
    >
      {children}
    </Component>
  );
}

export function StaggerItem({
  children,
  className,
  as = 'div',
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'li' | 'article';
}) {
  const Component = motion[as];
  const reduce = useReducedMotionAfterHydration();
  return (
    <Component
      data-mx-reveal=""
      className={className}
      variants={{
        hidden: { opacity: 0, y: 24 },
        visible: { opacity: 1, y: 0, transition: reduce ? { duration: 0 } : { duration: 0.8, ease: EASE_OUT } },
      }}
    >
      {children}
    </Component>
  );
}
