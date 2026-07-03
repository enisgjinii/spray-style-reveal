import { motion } from "framer-motion";
import {
  Download,
  FastForward,
  Layers,
  Moon,
  MoreHorizontal,
  Move3d,
  Pause,
  Play,
  Repeat,
  Sparkles,
  Sun,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { SprayPhase } from "@/components/UndergroundRadioSpray";

interface SprayOptionsMenuProps {
  theme: "dark" | "light";
  loop: boolean;
  paused: boolean;
  speed: number;
  tiltEnabled: boolean;
  showCan: boolean;
  particlesEnabled: boolean;
  progress: number;
  phase: SprayPhase;
  onThemeToggle: () => void;
  onReplay: () => void;
  onPauseToggle: () => void;
  onSkipToEnd: () => void;
  onExportPng: () => void;
  onLoopChange: (value: boolean) => void;
  onSpeedChange: (value: number) => void;
  onTiltChange: (value: boolean) => void;
  onShowCanChange: (value: boolean) => void;
  onParticlesChange: (value: boolean) => void;
}

const phaseLabels: Record<SprayPhase, string> = {
  idle: "Ready",
  shake: "Shaking can",
  spray: "Spraying",
  done: "Complete",
};

export function SprayOptionsMenu({
  theme,
  loop,
  paused,
  speed,
  tiltEnabled,
  showCan,
  particlesEnabled,
  progress,
  phase,
  onThemeToggle,
  onReplay,
  onPauseToggle,
  onSkipToEnd,
  onExportPng,
  onLoopChange,
  onSpeedChange,
  onTiltChange,
  onShowCanChange,
  onParticlesChange,
}: SprayOptionsMenuProps) {
  const isDark = theme === "dark";
  const canPause = phase === "shake" || phase === "spray";
  const canSkip = phase !== "done" && phase !== "idle";

  const menuBtnClass = cn(
    "size-9 shrink-0 border shadow-lg backdrop-blur-md sm:size-10",
    isDark
      ? "border-white/15 bg-zinc-950/70 text-zinc-100 hover:bg-zinc-900"
      : "border-black/10 bg-white/80 text-zinc-900 hover:bg-white",
  );

  return (
    <motion.div
      className="pointer-events-auto absolute right-3 top-3 z-30 flex items-center gap-2 sm:right-4 sm:top-4"
      style={{ marginTop: "env(safe-area-inset-top, 0px)" }}
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.2, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      {canPause && (
        <Button
          type="button"
          size="icon"
          variant="outline"
          onClick={onPauseToggle}
          aria-label={paused ? "Resume animation" : "Pause animation"}
          className={menuBtnClass}
        >
          {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
        </Button>
      )}

      <Button
        type="button"
        size="icon"
        variant="outline"
        onClick={onReplay}
        aria-label="Replay animation"
        className={menuBtnClass}
      >
        <Play className="size-4" />
      </Button>

      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            size="icon"
            variant="outline"
            aria-label="Open options"
            className={cn("relative", menuBtnClass)}
          >
            <MoreHorizontal className="size-4" />
            {(phase === "spray" || paused) && (
              <span
                className={cn(
                  "absolute right-1.5 top-1.5 size-2 rounded-full",
                  paused ? "bg-amber-400" : "animate-pulse bg-primary",
                )}
              />
            )}
          </Button>
        </PopoverTrigger>

        <PopoverContent
          align="end"
          side="bottom"
          sideOffset={8}
          className={cn(
            "max-h-[min(80vh,560px)] w-72 overflow-y-auto border p-0 shadow-2xl backdrop-blur-xl sm:w-80",
            isDark
              ? "border-white/10 bg-zinc-950/95 text-zinc-100"
              : "border-black/8 bg-white/95 text-zinc-900",
          )}
        >
          <div className="space-y-4 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-muted-foreground">
                  undergroundradio
                </p>
                <h2 className="mt-1 text-sm font-semibold">Options</h2>
              </div>
              <Badge
                variant="outline"
                className={cn(
                  "shrink-0 border",
                  phase === "spray" && !paused && "animate-pulse",
                  isDark ? "border-white/15 bg-white/5" : "border-black/10 bg-black/5",
                )}
              >
                {paused ? "Paused" : phaseLabels[phase]}
              </Badge>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Progress</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-1.5" />
            </div>

            <Separator className={isDark ? "bg-white/10" : "bg-black/8"} />

            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-normal">Spray speed</Label>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {speed.toFixed(1)}×
                  </span>
                </div>
                <Slider
                  min={0.5}
                  max={2}
                  step={0.1}
                  value={[speed]}
                  onValueChange={([v]) => onSpeedChange(v)}
                  aria-label="Spray speed"
                />
                <div className="flex justify-between text-[10px] text-muted-foreground">
                  <span>Slow</span>
                  <span>Fast</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="flex-1 gap-1.5"
                  disabled={!canPause}
                  onClick={onPauseToggle}
                >
                  {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
                  {paused ? "Resume" : "Pause"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="flex-1 gap-1.5"
                  disabled={!canSkip}
                  onClick={onSkipToEnd}
                >
                  <FastForward className="size-3.5" />
                  Skip
                </Button>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {isDark ? (
                    <Sun className="size-4 text-muted-foreground" />
                  ) : (
                    <Moon className="size-4 text-muted-foreground" />
                  )}
                  <Label className="text-sm font-normal">
                    {isDark ? "Light mode" : "Dark mode"}
                  </Label>
                </div>
                <Button type="button" size="sm" variant="secondary" onClick={onThemeToggle}>
                  Switch
                </Button>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Repeat className="size-4 text-muted-foreground" />
                  <Label htmlFor="options-loop" className="text-sm font-normal">
                    Loop animation
                  </Label>
                </div>
                <Switch id="options-loop" checked={loop} onCheckedChange={onLoopChange} />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Move3d className="size-4 text-muted-foreground" />
                  <Label htmlFor="options-tilt" className="text-sm font-normal">
                    3D parallax tilt
                  </Label>
                </div>
                <Switch id="options-tilt" checked={tiltEnabled} onCheckedChange={onTiltChange} />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Layers className="size-4 text-muted-foreground" />
                  <Label htmlFor="options-can" className="text-sm font-normal">
                    Show spray can
                  </Label>
                </div>
                <Switch id="options-can" checked={showCan} onCheckedChange={onShowCanChange} />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-4 text-muted-foreground" />
                  <Label htmlFor="options-particles" className="text-sm font-normal">
                    Mist particles
                  </Label>
                </div>
                <Switch
                  id="options-particles"
                  checked={particlesEnabled}
                  onCheckedChange={onParticlesChange}
                />
              </div>

              <div className="flex gap-2">
                <Button type="button" size="sm" className="flex-1 gap-1.5" onClick={onReplay}>
                  <Play className="size-3.5" />
                  Replay
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="flex-1 gap-1.5"
                  onClick={onExportPng}
                >
                  <Download className="size-3.5" />
                  PNG
                </Button>
              </div>
            </div>

            <Separator className={isDark ? "bg-white/10" : "bg-black/8"} />

            <p className="text-[10px] leading-relaxed text-muted-foreground">
              Shortcuts: <kbd className="rounded border px-1">Space</kbd> replay ·{" "}
              <kbd className="rounded border px-1">P</kbd> pause ·{" "}
              <kbd className="rounded border px-1">S</kbd> skip ·{" "}
              <kbd className="rounded border px-1">T</kbd> theme ·{" "}
              <kbd className="rounded border px-1">D</kbd> download
            </p>
          </div>
        </PopoverContent>
      </Popover>
    </motion.div>
  );
}
