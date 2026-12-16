/// <reference types="@webgpu/types" />
"use client";

import { useEffect, useRef } from "react";
import { horizon } from "./horizon";

async function renderHorizon(
  canvas: HTMLCanvasElement,
  controller: AbortController,
) {
  const { signal } = controller;
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter || signal.aborted) return;
  const device = await adapter.requestDevice();
  if (signal.aborted) {
    device.destroy();
    return;
  }
  signal.addEventListener("abort", () => device.destroy());
  void device.lost.then(() => controller.abort());
  const format = navigator.gpu.getPreferredCanvasFormat();
  const shader = device.createShaderModule({
    code: horizon,
  });
  const pipeline = await device.createRenderPipelineAsync({
    layout: "auto",
    vertex: { module: shader, entryPoint: "vertex" },
    fragment: { module: shader, entryPoint: "fs_main", targets: [{ format }] },
  });
  if (signal.aborted) return;
  const context = canvas.getContext("webgpu");
  if (!context) return controller.abort();
  context.configure({ device, format });
  const buffer = device.createBuffer({
    size: 16,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });
  const bindings = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer } }],
  });
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const config = new Float32Array(4);
  const startedAt = performance.now();
  let visible = false;
  let timer: number | undefined;
  const draw = () => {
    clearTimeout(timer);
    if (!visible || document.hidden || signal.aborted) return;
    config[0] = canvas.width;
    config[1] = canvas.height;
    config[2] =
      8 + (motion.matches ? 0 : (performance.now() - startedAt) / 1000);
    device.queue.writeBuffer(buffer, 0, config);
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
      colorAttachments: [
        {
          view: context.getCurrentTexture().createView(),
          loadOp: "clear",
          storeOp: "store",
        },
      ],
    });
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindings);
    pass.draw(3);
    pass.end();
    device.queue.submit([encoder.finish()]);
    canvas.style.opacity = "1";
    if (!motion.matches) timer = window.setTimeout(draw, 1000 / 24);
  };
  const resize = new ResizeObserver(([{ contentRect }]) => {
    const scale = Math.min(1, 1600 / contentRect.width);
    canvas.width = Math.max(1, Math.round(contentRect.width * scale));
    canvas.height = Math.max(1, Math.round(contentRect.height * scale));
    draw();
  });
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    draw();
  });
  resize.observe(canvas);
  visibility.observe(canvas);
  document.addEventListener("visibilitychange", draw, { signal });
  motion.addEventListener("change", draw, { signal });
  signal.addEventListener("abort", () => {
    clearTimeout(timer);
    resize.disconnect();
    visibility.disconnect();
    context.unconfigure();
    canvas.style.opacity = "0";
  });
}

export function HorizonBackground() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const controller = new AbortController();
    void renderHorizon(ref.current, controller).catch(() => controller.abort());
    return () => controller.abort();
  }, []);
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 size-full opacity-0 motion-safe:transition-opacity motion-safe:duration-500"
    />
  );
}
