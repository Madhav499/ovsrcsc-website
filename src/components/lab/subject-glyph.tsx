import { Atom, CircuitBoard, FlaskConical, Leaf, Microscope, Orbit, Sigma, Waves, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const GLYPHS: Record<string, LucideIcon> = {
  physics: Waves,
  chemistry: FlaskConical,
  astronomy: Orbit,
  electronics: CircuitBoard,
  mathematics: Sigma,
  biology: Microscope,
  'environmental-science': Leaf,
  'general-science': Atom,
};

/**
 * Designed stand-in when an experiment has no photograph: the subject's mark
 * drawn large over the instrument grid, in the subject's signal colour.
 */
export function SubjectGlyph({ subject, className }: { subject: string; className?: string }) {
  const Icon = GLYPHS[subject] ?? Atom;
  return (
    <div data-subject={subject} aria-hidden="true" className={cn('overflow-hidden bg-(--lab-bg)', className ?? 'relative')}>
      <div className="lab-grid absolute inset-0 opacity-70" />
      <Icon className="absolute -bottom-[12%] -right-[6%] aspect-square h-[88%] w-auto text-(--lab-subject) opacity-[0.18]" strokeWidth={0.75} />
      <Icon className="absolute left-5 top-5 size-7 text-(--lab-subject)" strokeWidth={1.5} />
    </div>
  );
}
