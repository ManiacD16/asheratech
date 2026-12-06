'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

/** Upper bound on simulated cells, so large sections stay cheap. */
const MAX_CELLS = 36000;
/** How much of each wave survives a frame (closer to 1 = longer ripples). */
const DAMPING = 0.975;
/** Light direction across the surface (normalised x, y). */
const LIGHT_X = -0.55;
const LIGHT_Y = -0.84;

/**
 * A liquid layer for the metallic blue surfaces. It runs a small wave
 * simulation on a coarse grid, shades the ripples as highlights and troughs,
 * and lets the browser stretch that image smoothly over its parent. The
 * pointer drags a wake through it; occasional soft drops keep it alive.
 *
 * Place it as the first child of a dark surface. It sits behind the
 * surface's content and ignores the pointer, so nothing underneath changes.
 */
export function LiquidMetal({
  className,
  cell = 8,
  ambient = true,
}: {
  className?: string;
  /** Smallest cell size in CSS pixels; larger is softer and cheaper. */
  cell?: number;
  /** Let random drops fall when nobody is moving the pointer. */
  ambient?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    // Keep the layer behind the host's content but above its background.
    if (getComputedStyle(host).position === 'static') {
      host.style.position = 'relative';
    }
    host.style.isolation = 'isolate';

    const coarse = window.matchMedia('(pointer: coarse)').matches;
    let width = 0;
    let height = 0;
    let current = new Float32Array(0);
    let previous = new Float32Array(0);
    let image: ImageData | null = null;
    let visible = false;
    let frame = 0;
    let lastPoint: { x: number; y: number } | null = null;
    let nextAmbient = 0;

    const resize = () => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const minimum = coarse ? cell * 1.5 : cell;
      const size = Math.max(
        minimum,
        Math.sqrt((rect.width * rect.height) / MAX_CELLS),
      );
      width = Math.max(8, Math.round(rect.width / size));
      height = Math.max(8, Math.round(rect.height / size));
      canvas.width = width;
      canvas.height = height;
      current = new Float32Array(width * height);
      previous = new Float32Array(width * height);
      image = context.createImageData(width, height);
    };

    const drop = (x: number, y: number, radius: number, strength: number) => {
      const cx = Math.round(x);
      const cy = Math.round(y);
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const px = cx + dx;
          const py = cy + dy;
          if (px < 1 || py < 1 || px >= width - 1 || py >= height - 1) continue;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance > radius) continue;
          const falloff = 0.5 + 0.5 * Math.cos((distance / radius) * Math.PI);
          current[py * width + px] += strength * falloff;
        }
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!visible || !width) return;
      const rect = host.getBoundingClientRect();
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      if (!inside) {
        lastPoint = null;
        return;
      }
      const x = ((event.clientX - rect.left) / rect.width) * width;
      const y = ((event.clientY - rect.top) / rect.height) * height;
      const from = lastPoint ?? { x, y };
      const distance = Math.hypot(x - from.x, y - from.y);
      // Faster strokes push harder; dropping along the path keeps a wake.
      const strength = Math.min(1.2, 0.3 + distance * 0.12);
      const steps = Math.max(1, Math.ceil(distance));
      for (let step = 1; step <= steps; step++) {
        const t = step / steps;
        drop(
          from.x + (x - from.x) * t,
          from.y + (y - from.y) * t,
          3,
          strength / Math.sqrt(steps),
        );
      }
      lastPoint = { x, y };
    };

    const simulate = () => {
      for (let y = 1; y < height - 1; y++) {
        const row = y * width;
        for (let x = 1; x < width - 1; x++) {
          const i = row + x;
          const value =
            (current[i - 1] +
              current[i + 1] +
              current[i - width] +
              current[i + width]) *
              0.5 -
            previous[i];
          previous[i] = value * DAMPING;
        }
      }
      const swap = current;
      current = previous;
      previous = swap;
    };

    const shade = () => {
      if (!image) return;
      const data = image.data;
      for (let y = 0; y < height; y++) {
        const row = y * width;
        for (let x = 0; x < width; x++) {
          const i = row + x;
          const left = current[x > 0 ? i - 1 : i];
          const right = current[x < width - 1 ? i + 1 : i];
          const up = current[y > 0 ? i - width : i];
          const down = current[y < height - 1 ? i + width : i];
          const slope = (left - right) * LIGHT_X + (up - down) * LIGHT_Y;
          const light = Math.max(-1, Math.min(1, slope * 0.9));
          const o = i * 4;
          if (light > 0) {
            // Glints go from ice blue to white at the crest.
            const glint = light * light;
            data[o] = 150 + 105 * glint;
            data[o + 1] = 205 + 50 * glint;
            data[o + 2] = 255;
            data[o + 3] = Math.min(170, light * 210);
          } else {
            // Troughs deepen toward indigo.
            data[o] = 4;
            data[o + 1] = 3;
            data[o + 2] = 40;
            data[o + 3] = Math.min(130, -light * 170);
          }
        }
      }
      context.putImageData(image, 0, 0);
    };

    const tick = (time: number) => {
      frame = 0;
      if (!visible || !width) return;
      if (ambient && time > nextAmbient) {
        drop(
          1 + Math.random() * (width - 2),
          1 + Math.random() * (height - 2),
          2 + Math.round(Math.random() * 2),
          0.5 + Math.random() * 0.6,
        );
        nextAmbient = time + 900 + Math.random() * 1400;
      }
      simulate();
      shade();
      frame = requestAnimationFrame(tick);
    };

    const start = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else lastPoint = null;
    });
    intersection.observe(host);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [cell, ambient]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn('liquid-metal', className)}
    />
  );
}
