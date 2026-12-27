import { useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';

interface SwipeComparatorProps {
  leftImage: string;
  rightImage: string;
  leftLabel: string;
  rightLabel: string;
  aspectClass?: string;
}

export default function SwipeComparator({
  leftImage,
  rightImage,
  leftLabel,
  rightLabel,
  aspectClass = 'aspect-square',
}: SwipeComparatorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [pct, setPct] = useState(50);
  const draggingRef = useRef(false);

  const updateFromClientX = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const next = Math.max(2, Math.min(98, ((clientX - rect.left) / rect.width) * 100));
    setPct(next);
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${aspectClass} overflow-hidden rounded-xl border border-slate-700/60 bg-slate-950 select-none cursor-ew-resize touch-none`}
      onPointerDown={(e) => {
        draggingRef.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current) return;
        updateFromClientX(e.clientX);
      }}
      onPointerUp={() => {
        draggingRef.current = false;
      }}
      onPointerCancel={() => {
        draggingRef.current = false;
      }}
      role="slider"
      aria-label="Compare imagery layers"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') setPct((v) => Math.max(2, v - 4));
        if (e.key === 'ArrowRight') setPct((v) => Math.min(98, v + 4));
      }}
    >
      {/* Right (base) layer */}
      <img
        src={rightImage}
        alt={rightLabel}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        draggable={false}
      />

      {/* Left (clipped) layer */}
      <div
        className="absolute inset-0 overflow-hidden pointer-events-none"
        style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }}
      >
        <img
          src={leftImage}
          alt={leftLabel}
          className="w-full h-full object-cover"
          draggable={false}
        />
      </div>

      {/* Labels */}
      <span className="pointer-events-none absolute top-2 left-2 rounded-md bg-slate-950/80 border border-slate-600/50 px-2 py-0.5 text-[10px] font-semibold text-slate-100 backdrop-blur-sm">
        {leftLabel}
      </span>
      <span className="pointer-events-none absolute top-2 right-2 rounded-md bg-slate-950/80 border border-sky-400/40 px-2 py-0.5 text-[10px] font-semibold text-sky-200 backdrop-blur-sm">
        {rightLabel}
      </span>

      {/* Divider handle */}
      <div
        className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.85)]"
        style={{ left: `${pct}%` }}
      >
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-slate-950/90 border border-sky-300 text-sky-200 flex items-center justify-center shadow-lg">
          <MoveHorizontal className="w-3.5 h-3.5" />
        </div>
      </div>
    </div>
  );
}
