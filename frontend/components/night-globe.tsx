"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { Crosshair, Minus, Plus } from "lucide-react";
import { useCities, useEnvironment } from "./providers";
import { createGlobe, project } from "@/lib/globe";
import { useGlobeCamera } from "./use-globe-camera";

export function NightGlobe() {
  const { city, selectCity } = useEnvironment();
  const cities = useCities();
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ReturnType<typeof createGlobe> | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "fallback">(
    "loading",
  );
  const [size, setSize] = useState({ width: 1, height: 1 });
  const home = { latitude: city.latitude, longitude: city.longitude, zoom: 1 };
  const { camera, moving, zoom, reset, position, pan, begin, drag, end } =
    useGlobeCamera(home, status === "ready", size);
  const locations = [
    ...(cities.data?.cities ?? []).filter(
      (c) => c.id !== city.id && !c.id.startsWith("geo-"),
    ),
    city,
  ];

  useEffect(() => {
    const el = canvas.current!;
    const image = new Image();
    const fallback = () => setStatus("fallback");
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) setSize({ width, height });
    });
    observer.observe(el);
    el.addEventListener("webglcontextlost", fallback);
    try {
      const globe = createGlobe(el);
      renderer.current = globe;
      image.onload = () => {
        try {
          globe.load(image);
          setStatus("ready");
        } catch {
          fallback();
        }
      };
      image.onerror = fallback;
      image.src = globe.small ? "/earth-night-small.webp" : "/earth-night.webp";
    } catch {
      queueMicrotask(fallback);
    }
    return () => {
      observer.disconnect();
      image.onload = image.onerror = null;
      el.removeEventListener("webglcontextlost", fallback);
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, []);
  useLayoutEffect(() => {
    if (status === "ready") renderer.current?.draw(camera);
  }, [camera, status]);

  if (status === "fallback")
    return (
      <div className="globe-fallback">
        <div>
          <p role="status">3D view unavailable</p>
          <select
            aria-label="Choose a monitoring city"
            value={city.id}
            onChange={(e) => {
              const next = locations.find((item) => item.id === e.target.value);
              if (next) selectCity(next);
            }}
          >
            {locations.map((item) => (
              <option value={item.id} key={item.id}>
                {item.name}, {item.country}
              </option>
            ))}
          </select>
          <Link href="/city">View city details</Link>
        </div>
      </div>
    );
  return (
    <>
      <canvas
        ref={canvas}
        className="night-canvas map-canvas"
        data-status={status}
        data-moving={moving}
        aria-label="Earth at night. Use arrow keys to rotate, plus and minus to zoom, and Home to recenter."
        tabIndex={0}
        onPointerDown={begin}
        onPointerMove={drag}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
        onDoubleClick={() => zoom(1.5)}
        onKeyDown={(e) => {
          const actions: Record<string, () => void> = {
            ArrowUp: () => pan(0, 90, 240),
            ArrowDown: () => pan(0, -90, 240),
            ArrowRight: () => pan(-90, 0, 240),
            ArrowLeft: () => pan(90, 0, 240),
            Home: reset,
            "+": () => zoom(1.25),
            "=": () => zoom(1.25),
            "-": () => zoom(0.8),
          };
          if (Object.hasOwn(actions, e.key)) {
            e.preventDefault();
            actions[e.key]();
          }
        }}
      />
      {status === "loading" && (
        <span className="globe-loading" role="status">
          Loading Earth at night…
        </span>
      )}
      {status === "ready" &&
        locations.map((item) => {
          const point = project(item, camera);
          if (
            !point ||
            point.x < 8 ||
            point.x > camera.width - 8 ||
            point.y < 8 ||
            point.y > camera.height - 8
          )
            return null;
          const selected = item.id === city.id;
          return (
            <button
              key={item.id}
              className={`globe-pin ${selected ? "selected" : ""} ${point.x > size.width - (size.width < 820 ? 190 : 240) ? "flip" : ""}`}
              style={{ left: point.x, top: point.y }}
              aria-label={`Select ${item.name}`}
              aria-pressed={selected}
              onClick={() => (selected ? reset() : selectCity(item))}
            >
              <span className="pin-core" />
              <span className="pin-title">{item.name}</span>
            </button>
          );
        })}
      <div className="globe-tools">
        <button
          aria-label="Recenter on selected city"
          title="Recenter"
          onClick={reset}
        >
          <Crosshair />
        </button>
        <div>
          <button
            aria-label="Zoom in"
            disabled={position.zoom >= 3.5}
            onClick={() => zoom(1.25)}
          >
            <Plus />
          </button>
          <button
            aria-label="Zoom out"
            disabled={position.zoom <= 0.42}
            onClick={() => zoom(0.8)}
          >
            <Minus />
          </button>
        </div>
      </div>
    </>
  );
}
