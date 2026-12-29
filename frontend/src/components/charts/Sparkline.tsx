"use client";

export function Sparkline({
  values,
  up = true,
  className = "h-5 w-16",
  width = 64,
  height = 20,
}: {
  values: number[];
  up?: boolean;
  className?: string;
  width?: number;
  height?: number;
}) {
  if (!values.length) return <svg className={className} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" />;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = 2;
  const pts = values.map((v, i) => {
    const x = (i / Math.max(1, values.length - 1)) * width;
    const y = pad + (1 - (v - min) / span) * (height - pad * 2);
    return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  return (
    <svg className={className} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={pts.join(" ")} fill="none" stroke={up ? "rgb(47 179 122)" : "rgb(224 72 78)"} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
