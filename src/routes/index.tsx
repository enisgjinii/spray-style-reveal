import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import SprayPaintLogo from "@/components/SprayPaintLogo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Spray Paint Logo" },
      { name: "description", content: "Graffiti-style spray paint SVG logo animation." },
    ],
  }),
  component: Index,
});

function Index() {
  const [color, setColor] = useState("#f4f4f5");
  const [duration, setDuration] = useState(4500);
  const [density, setDensity] = useState(0.6);
  const [drips, setDrips] = useState(true);
  const [loop, setLoop] = useState(false);
  const [playKey, setPlayKey] = useState(0);

  return (
    <div
      className="min-h-screen w-full text-zinc-100"
      style={{
        backgroundColor: "#0b0b0c",
        backgroundImage:
          "radial-gradient(1200px 600px at 20% 10%, rgba(255,255,255,0.04), transparent 60%), radial-gradient(800px 500px at 80% 90%, rgba(255,255,255,0.03), transparent 60%), url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.25 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>\")",
      }}
    >
      <div className="mx-auto max-w-5xl px-6 py-12">
        <header className="mb-10">
          <p className="text-xs uppercase tracking-[0.3em] text-zinc-500">Component demo</p>
          <h1 className="mt-2 text-3xl font-semibold">SprayPaintLogo</h1>
          <p className="mt-2 max-w-xl text-sm text-zinc-400">
            Graffiti-style reveal of an SVG logo with overspray, particles, and optional drips.
            Drop your own SVG paths into <code className="text-zinc-300">SprayPaintLogo.tsx</code>.
          </p>
        </header>

        <div
          className="relative overflow-hidden rounded-2xl border border-white/5 p-6 md:p-10"
          style={{
            background:
              "linear-gradient(180deg, #131316 0%, #0d0d0f 100%)",
            boxShadow: "inset 0 0 120px rgba(0,0,0,0.6)",
          }}
        >
          <SprayPaintLogo
            color={color}
            duration={duration}
            particleDensity={density}
            dripEnabled={drips}
            loop={loop}
            playKey={playKey}
            className="w-full"
          />
        </div>

        <div className="mt-8 grid gap-6 rounded-2xl border border-white/5 bg-white/[0.02] p-6 md:grid-cols-2">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setPlayKey((k) => k + 1)}
              className="rounded-md bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-white"
            >
              ▶ Restart
            </button>
            <label className="flex items-center gap-2 text-sm text-zinc-300">
              Color
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-8 w-10 cursor-pointer rounded border border-white/10 bg-transparent"
              />
            </label>
          </div>

          <Control label={`Speed (${duration}ms)`}>
            <input
              type="range"
              min={1500}
              max={9000}
              step={100}
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="w-full"
            />
          </Control>

          <Control label={`Particle density (${density.toFixed(2)})`}>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={density}
              onChange={(e) => setDensity(Number(e.target.value))}
              className="w-full"
            />
          </Control>

          <div className="flex items-center gap-6">
            <Toggle label="Drips" checked={drips} onChange={setDrips} />
            <Toggle label="Loop" checked={loop} onChange={setLoop} />
          </div>
        </div>

        <p className="mt-6 text-xs text-zinc-500">
          Tip: open <code>src/components/SprayPaintLogo.tsx</code> and search for{" "}
          <code>PASTE YOUR SVG PATHS HERE</code>.
        </p>
      </div>
    </div>
  );
}

function Control({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-2 text-sm text-zinc-300">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-300">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-zinc-200"
      />
      {label}
    </label>
  );
}
