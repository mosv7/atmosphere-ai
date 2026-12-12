"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  ChartNoAxesCombined,
  Cloud,
  Earth,
  GitCompareArrows,
  Layers3,
  Moon,
  Sun,
} from "lucide-react";
import { useEnvironment } from "./providers";
import { SlidingHighlight, switchTheme } from "./motion";
import { CitySearch } from "./city-search";
import { Button } from "./ui/button";
const mainLinks = [
  ["/", "Globe", Earth],
  ["/city", "Cities", ChartNoAxesCombined],
  ["/forecast", "Forecast", Cloud],
  ["/comparison", "Compare", GitCompareArrows],
  ["/models", "Models", Layers3],
] as const;
export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { theme, toggleTheme, city } = useEnvironment();
  function links() {
    return mainLinks.map(([href, label, Icon]) => (
      <Link
        key={href}
        href={href}
        aria-current={path === href ? "page" : undefined}
      >
        <Icon size={18} aria-hidden />
        {label}
      </Link>
    ));
  }
  return (
    <div className="workspace">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="topbar">
        <Link href="/" className="brand" aria-label="Atmosphere AI overview">
          <svg
            viewBox="0 0 52 40"
            width="46"
            height="38"
            fill="none"
            strokeWidth="2.4"
            aria-hidden
          >
            <circle cx="26" cy="20" r="15" stroke="currentColor" />
            <ellipse
              cx="26"
              cy="20"
              rx="26"
              ry="7"
              transform="rotate(-29 26 20)"
              stroke="var(--accent)"
            />
          </svg>
          Atmosphere AI
        </Link>
        <nav aria-label="Main navigation" className="primary-links">
          <SlidingHighlight value={path} />
          {links()}
        </nav>
        <div className="topbar-actions">
          <CitySearch placeholder="Search a city" />
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            onClick={(event) => switchTheme(event.currentTarget, toggleTheme)}
          >
            {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
          </Button>
        </div>
      </header>
      <main id="main" className={path === "/" ? "overview" : undefined}>
        {children}
      </main>
      <footer className="app-footer">
        <a
          href="https://open-meteo.com/en/docs/air-quality-api"
          target="_blank"
          rel="noreferrer"
        >
          CAMS estimates · Open-Meteo
        </a>
        <span>{city.timezone}</span>
      </footer>
    </div>
  );
}
