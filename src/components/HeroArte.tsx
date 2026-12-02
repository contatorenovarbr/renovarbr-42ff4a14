import { Logo } from "@/components/Logo";

/** Centered brand mark with architectural line-drawing, orbits and soft glow. Decorative only. */
export function HeroArte() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[min(88vw,520px)]" aria-hidden={false}>
      <div className="hero-glow absolute inset-[18%] rounded-full" aria-hidden />
      <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden fill="none">
        <g className="stroke-silver/30" strokeWidth="0.6">
          {[60, 100, 140, 180, 220, 260, 300, 340].map((x) => <line key={`v${x}`} x1={x} y1="40" x2={x} y2="360" className="draw" style={{ animationDelay: `${x * 3}ms` }} pathLength={1} />)}
          {[80, 140, 200, 260, 320].map((y) => <line key={`h${y}`} x1="40" y1={y} x2="360" y2={y} className="draw" style={{ animationDelay: `${300 + y * 3}ms` }} pathLength={1} />)}
        </g>
        <path d="M70 330 V170 L140 120 V330 M140 330 V90 L210 50 L280 90 V330 M280 330 V150 L330 180 V330 M50 330 H350"
          className="draw stroke-silver/70" strokeWidth="1" pathLength={1} style={{ animationDelay: "500ms", animationDuration: "2.6s" }} />
        <g className="orbit">
          <ellipse cx="200" cy="200" rx="190" ry="72" className="stroke-silver/25" strokeWidth="0.7" />
          <circle cx="390" cy="200" r="2.5" className="fill-primary" />
        </g>
        <g className="orbit orbit-rev">
          <ellipse cx="200" cy="200" rx="150" ry="168" className="stroke-primary/25" strokeWidth="0.6" strokeDasharray="2 6" />
          <circle cx="200" cy="32" r="1.8" className="fill-silver" />
        </g>
        <line x1="40" y1="0" x2="360" y2="0" className="scan stroke-primary/40" strokeWidth="0.8" />
        {[[70, 170], [210, 50], [330, 180], [140, 120], [280, 90]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2" className="twinkle fill-primary" style={{ animationDelay: `${1200 + i * 700}ms` }} />
        ))}
      </svg>
      <div className="hero-logo absolute inset-0 flex items-center justify-center">
        <Logo className="[&_img]:h-auto [&_img]:w-[62%] [&_img]:max-w-none justify-center w-full" />
      </div>
    </div>
  );
}
