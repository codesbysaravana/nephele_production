import { useEffect, useRef } from "react";

/** Flat flowing wave. Amplitude follows getLevel() (0..1), or a gentle simulated swell when absent. */
export function Wave({ getLevel }: { getLevel?: () => number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, amp = 0.2, t = 0;
    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== w * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const target = getLevel ? Math.max(0.12, getLevel()) : 0.55 + 0.35 * Math.sin(t * 1.7);
      amp += (target - amp) * 0.25;
      if (!reduce) t += 0.05;
      ctx.strokeStyle = "#0b0807";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const [k, width, speed, freq] of [[1, 5, 1, 2.2], [0.55, 3, -1.4, 3.4]] as const) {
        ctx.lineWidth = width;
        ctx.globalAlpha = k === 1 ? 1 : 0.55;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 2) {
          const u = x / w;
          const env = Math.sin(Math.PI * u) ** 1.5;
          const y = h / 2 + Math.sin(u * Math.PI * 2 * freq + t * 3 * speed) * env * amp * h * 0.42 * k;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [getLevel]);
  return <canvas ref={ref} className="wave" aria-hidden="true" />;
}
