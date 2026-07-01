import { motion } from "framer-motion";
import { Moon, MoreHorizontal, Play, Repeat, Sun } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { SprayPhase } from "@/components/UndergroundRadioSpray";

interface SprayOptionsMenuProps {
  theme: "dark" | "light";
  loop: boolean;
  progress: number;
  phase: SprayPhase;
  onThemeToggle: () => void;
  onReplay: () => void;
  onLoopChange: (value: boolean) => void;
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
  progress,
  phase,
  onThemeToggle,
  onReplay,
  onLoopChange,
}: SprayOptionsMenuProps) {
  const isDark = theme === "dark";

  return (
    <motion.div
      className="pointer-events-auto absolute right-3 top-3 z-30 flex items-center gap-2 sm:right-4 sm:top-4"
      style={{ marginTop: "env(safe-area-inset-top, 0px)" }}
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.2, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <Button
        type="button"
        size="icon"
        variant="outline"
        onClick={onReplay}
        aria-label="Replay animation"
        className={cn(
          "size-9 shrink-0 border shadow-lg backdrop-blur-md sm:size-10",
          isDark
            ? "border-white/15 bg-zinc-950/70 text-zinc-100 hover:bg-zinc-900"
            : "border-black/10 bg-white/80 text-zinc-900 hover:bg-white",
        )}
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
            className={cn(
              "relative size-9 shrink-0 border shadow-lg backdrop-blur-md sm:size-10",
              isDark
                ? "border-white/15 bg-zinc-950/70 text-zinc-100 hover:bg-zinc-900"
                : "border-black/10 bg-white/80 text-zinc-900 hover:bg-white",
            )}
          >
            <MoreHorizontal className="size-4" />
            {phase === "spray" && (
              <span className="absolute right-1.5 top-1.5 size-2 animate-pulse rounded-full bg-primary" />
            )}
          </Button>
        </PopoverTrigger>

        <PopoverContent
          align="end"
          side="bottom"
          sideOffset={8}
          className={cn(
            "w-72 border p-0 shadow-2xl backdrop-blur-xl sm:w-80",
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
                  phase === "spray" && "animate-pulse",
                  isDark ? "border-white/15 bg-white/5" : "border-black/10 bg-black/5",
                )}
              >
                {phaseLabels[phase]}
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

            <div className="space-y-3">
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
                  <Play className="size-4 text-muted-foreground" />
                  <Label className="text-sm font-normal">Replay from start</Label>
                </div>
                <Button type="button" size="sm" onClick={onReplay}>
                  Play
                </Button>
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </motion.div>
  );
}
