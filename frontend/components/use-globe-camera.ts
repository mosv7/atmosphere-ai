"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { frame, travel, type View } from "@/lib/globe";
import { reducedMotion } from "./motion";

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));
type Sample = { x: number; y: number; time: number };

export function useGlobeCamera(
  home: View,
  ready: boolean,
  size: { width: number; height: number },
) {
  const [position, setPosition] = useState<View>(() =>
    typeof window !== "undefined" && reducedMotion()
      ? home
      : { ...home, longitude: home.longitude - 12, zoom: 0.73 },
  );
  const [moving, setMoving] = useState(true);
  const camera = useMemo(
    () => frame(position, size.width, size.height),
    [position, size],
  );
  const current = useRef(position);
  const target = useRef(home);
  const motion = useRef(0);
  const pointers = useRef(new Map<number, Sample>());
  const velocity = useRef({ x: 0, y: 0 });
  const move = useCallback((next: View, duration = 0, fly = false) => {
    cancelAnimationFrame(motion.current);
    const from = current.current;
    target.current = next;
    const start = performance.now();
    function step(now: number) {
      const t =
        duration && !reducedMotion()
          ? Math.max(0, (now - start) / duration)
          : 1;
      current.current = travel(from, next, t, fly);
      setPosition(current.current);
      setMoving(t < 1);
      if (t < 1) motion.current = requestAnimationFrame(step);
    }
    if (duration) motion.current = requestAnimationFrame(step);
    else step(start);
  }, []);
  const { latitude, longitude } = home;
  useEffect(() => {
    if (ready) move({ latitude, longitude, zoom: 1 }, 860, true);
    return () => cancelAnimationFrame(motion.current);
  }, [latitude, longitude, move, ready]);

  function pan(dx: number, dy: number, duration = 0) {
    const v = duration ? target.current : current.current;
    const scale = 32 / camera.radius;
    move(
      {
        ...v,
        longitude:
          v.longitude - (dx * scale) / Math.max(0.24, Math.cos(camera.lat)),
        latitude: clamp(v.latitude + dy * scale, -90, 90),
      },
      duration,
    );
  }
  function zoom(factor: number, duration = 330) {
    const v = target.current;
    move({ ...v, zoom: clamp(v.zoom * factor, 0.42, 3.5) }, duration);
  }
  function reset() {
    move(home, 620, true);
  }
  function begin(e: React.PointerEvent<HTMLCanvasElement>) {
    if (e.button !== 0 || pointers.current.size >= 2) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      time: e.timeStamp,
    });
    velocity.current = { x: 0, y: 0 };
    move(current.current);
  }
  function drag(e: React.PointerEvent<HTMLCanvasElement>) {
    const last = pointers.current.get(e.pointerId);
    if (!last) return;
    const x = e.clientX,
      y = e.clientY,
      time = e.timeStamp;
    pointers.current.set(e.pointerId, { x, y, time });
    if (pointers.current.size === 2) {
      const [first, second] = pointers.current.values();
      const other =
        first === pointers.current.get(e.pointerId) ? second : first;
      const previous = Math.hypot(last.x - other.x, last.y - other.y);
      if (previous > 4)
        zoom(Math.hypot(x - other.x, y - other.y) / previous, 0);
      return;
    }
    const dx = x - last.x,
      dy = y - last.y;
    const elapsed = Math.max(8, time - last.time);
    velocity.current = {
      x: clamp(dx / elapsed, -1.8, 1.8),
      y: clamp(dy / elapsed, -1.8, 1.8),
    };
    pan(dx, dy);
  }
  function end(e: React.PointerEvent<HTMLCanvasElement>) {
    const last = pointers.current.get(e.pointerId);
    pointers.current.delete(e.pointerId);
    if (
      !last ||
      pointers.current.size ||
      e.type !== "pointerup" ||
      e.timeStamp - last.time > 75 ||
      reducedMotion()
    )
      return;
    const { x, y } = velocity.current;
    if (Math.hypot(x, y) > 0.08) pan(x * 115, y * 115, 345);
  }
  return { camera, moving, zoom, reset, position, pan, begin, drag, end };
}
