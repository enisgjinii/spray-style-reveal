import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import UndergroundRadioSpray, {
  type SprayPhase,
  type SprayTheme,
} from "@/components/UndergroundRadioSpray";
import { SprayOptionsMenu } from "@/components/SprayOptionsMenu";

const THEME_STORAGE_KEY = "undergroundradio-spray-theme";

function getStoredTheme(): SprayTheme | null {
  if (typeof window === "undefined") return null;
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  return saved === "dark" || saved === "light" ? saved : null;
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "undergroundradio — 3D Spray Paint Logo" },
      {
        name: "description",
        content:
          "Professional 3D spray paint SVG animation for undergroundradio with Framer Motion and responsive design.",
      },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
    ],
  }),
  component: Index,
});

function Index() {
  const [theme, setTheme] = useState<SprayTheme>("dark");
  const [loop, setLoop] = useState(false);
  const [playKey, setPlayKey] = useState(0);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<SprayPhase>("idle");

  const isDark = theme === "dark";

  useEffect(() => {
    setTheme(getStoredTheme() ?? "dark");
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.style.colorScheme = theme;
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [isDark, theme]);

  const handleProgress = useCallback((value: number, nextPhase: SprayPhase) => {
    setProgress(value);
    setPhase(nextPhase);
  }, []);

  return (
    <div
      className={`fixed inset-0 bg-background text-foreground ${isDark ? "dark" : ""}`}
      style={{
        backgroundColor: isDark ? "#000" : "#fff",
        paddingLeft: "env(safe-area-inset-left)",
        paddingRight: "env(safe-area-inset-right)",
      }}
    >
      <main className="relative h-full min-h-0 w-full">
        <UndergroundRadioSpray
          key={playKey}
          theme={theme}
          loop={loop}
          className="absolute inset-0"
          onProgress={handleProgress}
        />

        <SprayOptionsMenu
          theme={theme}
          loop={loop}
          progress={progress}
          phase={phase}
          onThemeToggle={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          onReplay={() => setPlayKey((k) => k + 1)}
          onLoopChange={setLoop}
        />

        <motion.div
          className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center pt-4 sm:pt-6"
          style={{ paddingTop: "max(1rem, env(safe-area-inset-top))" }}
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.5 }}
        >
          <p
            className="text-center text-[10px] font-medium uppercase tracking-[0.35em] sm:text-xs"
            style={{ color: isDark ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.35)" }}
          >
            Live spray reveal
          </p>
        </motion.div>
      </main>
    </div>
  );
}
