import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import SprayPaintLogo from "@/components/SprayPaintLogo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Spray Paint Logo — Three.js" },
      { name: "description", content: "Graffiti-style spray paint SVG logo animation built with Three.js." },
    ],
  }),
  component: Index,
});

const FONTS = [
  { value: "Rubik Wet Paint", label: "Rubik Wet Paint (drippy)" },
  { value: "Rubik Glitch", label: "Rubik Glitch (chaotic)" },
  { value: "Bungee Shade", label: "Bungee Shade (block 3D)" },
];

function Index() {
  const [tag, setTag] = useState("UNDERGROUND RADIO");
  const [font, setFont] = useState(FONTS[0].value);
  const [color, setColor] = useState("#0a0a0b");
  const [spray, setSpray] = useState("#0a0a0b");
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
          "radial-gradient(1200px 600px at 20% 10%, rgba(120,120,120,0.10), transparent 60%), radial-gradient(800px 500px at 80% 90%, rgba(80,80,80,0.08), transparent 60%), url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.35 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>\")",
      }}
    >
      <div className="mx-auto max-w-5xl px-6 py-12">
        <header className="mb-10">
          <p className="text-xs uppercase tracking-[0.3em] text-zinc-500">Three.js demo</p>
          <h1 className="mt-2 text-3xl font-semibold">SprayPaintLogo</h1>
          <p className="mt-2 max-w-xl text-sm text-zinc-400">
            Graffiti tag reveal with GLSL overspray edge, GPU particles, and drips. Type your tag,
            pick a font — or drop in your own SVG paths inside <code className="text-zinc-300">SprayPaintLogo.tsx</code>.
          </p>
        </header>

        <div
          className="relative overflow-hidden rounded-2xl border border-white/5"
          style={{
            background:
              "linear-gradient(180deg, #18181b 0%, #0c0c0e 100%)",
            boxShadow: "inset 0 0 160px rgba(0,0,0,0.7)",
          }}
        >
          {/* wall texture overlay */}
          <div
            className="pointer-events-none absolute inset-0 opacity-40 mix-blend-overlay"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.6' numOctaves='3'/><feColorMatrix values='0 0 0 0 0.3  0 0 0 0 0.3  0 0 0 0 0.3  0 0 0 0.6 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>\")",
            }}
          />
          <div className="relative p-6 md:p-10">
            <SprayPaintLogo
              text={tag}
              font={font}
              color={color}
              sprayColor={spray}
              duration={duration}
              particleDensity={density}
              dripEnabled={drips}
              loop={loop}
              playKey={playKey}
              className="w-full"
            />
          </div>
        </div>

        <div className="mt-8 grid gap-6 rounded-2xl border border-white/5 bg-white/[0.02] p-6 md:grid-cols-2">
          <label className="flex flex-col gap-2 text-sm text-zinc-300 md:col-span-2">
            <span>Tag text</span>
            <input
              type="text"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              maxLength={32}
              className="rounded-md border border-white/10 bg-black/40 px-3 py-2 text-zinc-100 outline-none focus:border-white/30"
            />
          </label>

          <label className="flex flex-col gap-2 text-sm text-zinc-300">
            <span>Font</span>
            <select
              value={font}
              onChange={(e) => setFont(e.target.value)}
              className="rounded-md border border-white/10 bg-black/40 px-3 py-2 text-zinc-100 outline-none focus:border-white/30"
            >
              {FONTS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-end gap-3">
            <button
              onClick={() => setPlayKey((k) => k + 1)}
              className="rounded-md bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-white"
            >
              ▶ Restart
            </button>
            <label className="flex items-center gap-2 text-sm text-zinc-300">
              Paint
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-8 w-10 cursor-pointer rounded border border-white/10 bg-transparent"
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-zinc-300">
              Spray
              <input
                type="color"
                value={spray}
                onChange={(e) => setSpray(e.target.value)}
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
          Open <code>src/components/SprayPaintLogo.tsx</code> and search for{" "}
          <code>PASTE YOUR SVG PATHS HERE</code> to drop in your real logo.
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
