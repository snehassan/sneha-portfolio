"use client";

import { useRef, useState } from "react";

/** 16x16 pixel doodles: a 256-char string, "0" empty, "1"-"5" these colors. */
export const DOODLE_COLORS = ["", "#1c1c1a", "#e0607e", "#6fa8dc", "#5aa469", "#f0b429"];
export const EMPTY_DOODLE = "0".repeat(256);

export function Doodle({ data, size = 96, label = "pixel doodle" }: { data: string; size?: number; label?: string }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" role="img" aria-label={label} style={{ display: "block", imageRendering: "pixelated" }}>
      {[...data].map((ch, i) =>
        ch !== "0" ? <rect key={i} x={i % 16} y={Math.floor(i / 16)} width={1} height={1} fill={DOODLE_COLORS[Number(ch)] || "#1c1c1a"} /> : null,
      )}
    </svg>
  );
}

/** Click or drag to paint. Pick a color, or the eraser. */
export function DoodlePad({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [color, setColor] = useState(1);
  const drawing = useRef(false);
  const ref = useRef<SVGSVGElement>(null);

  const paintAt = (clientX: number, clientY: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = Math.floor(((clientX - r.left) / r.width) * 16);
    const y = Math.floor(((clientY - r.top) / r.height) * 16);
    if (x < 0 || x > 15 || y < 0 || y > 15) return;
    const i = y * 16 + x;
    const ch = String(color);
    if (value[i] === ch) return;
    onChange(value.slice(0, i) + ch + value.slice(i + 1));
  };

  return (
    <div className="doodle-pad">
      <svg
        ref={ref}
        viewBox="0 0 16 16"
        className="doodle-pad__canvas"
        shapeRendering="crispEdges"
        onPointerDown={(e) => {
          drawing.current = true;
          (e.target as Element).setPointerCapture?.(e.pointerId);
          paintAt(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => drawing.current && paintAt(e.clientX, e.clientY)}
        onPointerUp={() => (drawing.current = false)}
        onPointerCancel={() => (drawing.current = false)}
        role="img"
        aria-label="Drawing pad, 16 by 16 pixels"
      >
        {Array.from({ length: 256 }, (_, i) => (
          <rect
            key={i}
            x={i % 16}
            y={Math.floor(i / 16)}
            width={1}
            height={1}
            fill={value[i] !== "0" ? DOODLE_COLORS[Number(value[i])] : (i % 16) % 2 === Math.floor(i / 16) % 2 ? "#ffffff" : "#f4f1ea"}
          />
        ))}
      </svg>
      <div className="doodle-pad__tools">
        {DOODLE_COLORS.slice(1).map((c, i) => (
          <button
            key={c}
            type="button"
            aria-label={`color ${i + 1}`}
            aria-pressed={color === i + 1}
            className={"doodle-swatch" + (color === i + 1 ? " is-on" : "")}
            style={{ background: c }}
            onClick={() => setColor(i + 1)}
          />
        ))}
        <button type="button" aria-pressed={color === 0} className={"doodle-tool mono" + (color === 0 ? " is-on" : "")} onClick={() => setColor(0)}>
          eraser
        </button>
        <button type="button" className="doodle-tool mono" onClick={() => onChange(EMPTY_DOODLE)}>
          clear
        </button>
      </div>
    </div>
  );
}
