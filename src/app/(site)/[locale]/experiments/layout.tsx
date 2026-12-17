import '@/styles/meridian/lab.css';

/** The Science Lab has its own visual system (lab.css), scoped to this subtree. */
export default function ExperimentsLayout({ children }: { children: React.ReactNode }) {
  return <div className="lab min-h-[100svh]">{children}</div>;
}
