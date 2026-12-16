"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Card } from "@/components/ui/card";
import styles from "./feature-illustrations.module.css";
import home from "./home.module.css";

// Canvas adaptation of Hangry UI's Bayer pattern and waves.
// https://ui.razeev.com/r/dither-background.json
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function drawDither(context: CanvasRenderingContext2D, time: number) {
  const { width, height } = context.canvas;
  const frame = context.createImageData(width, height);
  const offset = Math.sin(time * 0.3) * 0.3;
  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height - 0.5;
    for (let x = 0; x < width; x++) {
      const u = (x + 0.5 - width / 2) / height;
      const wave = Math.sin(u * 5 + time) * Math.cos(v * 4 - time * 0.7);
      const swirl = Math.sin(Math.hypot(u + offset, v) * 12 - time);
      const brightness =
        0.4 + wave * 0.25 + swirl * 0.2 - Math.hypot(u, v) * 0.12;
      if (brightness > (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16) {
        frame.data[(y * width + x) * 4 + 3] = 255;
      }
    }
  }
  context.putImageData(frame, 0, 0);
  context.globalCompositeOperation = "source-in";
  context.fillRect(0, 0, width, height);
}

export function FeatureCard({
  illustration,
  children,
}: Readonly<{ illustration: ReactNode; children: ReactNode }>) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [hovered, setHovered] = useState(false);
  useEffect(() => {
    const canvas = ref.current;
    if (!hovered || !canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    canvas.width = Math.ceil(canvas.clientWidth / 4);
    canvas.height = Math.ceil(canvas.clientHeight / 4);
    const colors = getComputedStyle(canvas);
    context.fillStyle =
      colors.getPropertyValue("--dither-ink") ||
      colors.getPropertyValue("--accent");
    const start = performance.now();
    const draw = () => drawDither(context, (performance.now() - start) / 1000);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    const update = () => {
      clearInterval(timer);
      if (document.hidden) return;
      draw();
      if (!motion.matches) timer = window.setInterval(draw, 1000 / 20);
    };
    update();
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [hovered]);
  return (
    <Card
      className={home.featureCard}
      onPointerEnter={(event) => setHovered(event.pointerType !== "touch")}
      onPointerLeave={() => setHovered(false)}
    >
      <div className={styles.scene} aria-hidden="true">
        {illustration}
        <canvas ref={ref} />
      </div>
      {children}
    </Card>
  );
}
