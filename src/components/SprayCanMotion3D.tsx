import { motion, useSpring } from "framer-motion";
import { useEffect } from "react";

export interface SprayCanMotion3DProps {
  paintColor: string;
  theme: "dark" | "light";
  size: number;
  shaking: boolean;
  spraying: boolean;
}

function CanSvg({ paintColor, size }: { paintColor: string; size: number }) {
  const id = paintColor.replace("#", "");
  return (
    <svg
      width={size}
      height={size * 2}
      viewBox="0 0 58 116"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <defs>
        <linearGradient
          id={`body-${id}`}
          x1="7"
          x2="51"
          y1="46"
          y2="46"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#0a0a0c" />
          <stop offset="0.2" stopColor="#52525b" />
          <stop offset="0.55" stopColor="#18181b" />
          <stop offset="1" stopColor="#050506" />
        </linearGradient>
        <linearGradient
          id={`band-${id}`}
          x1="13"
          x2="45"
          y1="65"
          y2="65"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor={paintColor} stopOpacity="0.35" />
          <stop offset="0.5" stopColor={paintColor} />
          <stop offset="1" stopColor={paintColor} stopOpacity="0.5" />
        </linearGradient>
        <radialGradient id={`cap-${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop stopColor="#d4d4dc" />
          <stop offset="1" stopColor="#2a2a32" />
        </radialGradient>
        <filter id={`glow-${id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <ellipse cx="29" cy="110" rx="18" ry="5.5" fill="#000" opacity="0.5" />
      <path
        d="M11 38 C11 31 47 31 47 38 V100 C47 108 11 108 11 100 V38Z"
        fill={`url(#body-${id})`}
      />
      <path
        d="M14 40 C14 36 44 36 44 40 V98 C44 103 14 103 14 98 V40Z"
        fill={`url(#band-${id})`}
        opacity="0.95"
      />
      <ellipse cx="29" cy="38" rx="17.5" ry="6.5" fill="#7a7a86" />
      <ellipse cx="29" cy="100" rx="17.5" ry="7.5" fill="#111114" />
      <path d="M17 43 C22 46 36 46 41 43" stroke="#fff" strokeOpacity="0.28" strokeWidth="2" />
      <path
        d="M19 56 V86"
        stroke="#fff"
        strokeOpacity="0.35"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <rect x="19" y="18" width="20" height="21" rx="4" fill={`url(#cap-${id})`} />
      <rect x="23" y="6" width="12" height="15" rx="3" fill="#5a5a64" />
      <path
        d="M33 26 L52 17"
        stroke="#8a8a96"
        strokeWidth="3.5"
        strokeLinecap="round"
        filter={`url(#glow-${id})`}
      />
      <ellipse cx="52" cy="17" rx="4.8" ry="3" fill="#1e1e24" />
      <circle cx="52" cy="17" r="2" fill={paintColor} opacity="0.95" />
      <circle cx="52" cy="17" r="4.5" fill={paintColor} opacity="0.2" />
    </svg>
  );
}

/** CSS 3D spray can with Framer Motion shake, tilt, and mist. */
export function SprayCanMotion3D({
  paintColor,
  theme,
  size,
  shaking,
  spraying,
}: SprayCanMotion3DProps) {
  const rotateX = useSpring(shaking ? 14 : spraying ? -10 : 6, { stiffness: 180, damping: 18 });
  const rotateY = useSpring(spraying ? -34 : shaking ? 8 : -14, { stiffness: 160, damping: 16 });
  const rotateZ = useSpring(spraying ? -7 : 0, { stiffness: 200, damping: 20 });

  useEffect(() => {
    rotateX.set(shaking ? 14 : spraying ? -10 : 6);
    rotateY.set(spraying ? -34 : shaking ? 8 : -14);
    rotateZ.set(spraying ? -7 : 0);
  }, [shaking, spraying, rotateX, rotateY, rotateZ]);

  const mistW = Math.max(100, size * 2.2);
  const mistH = Math.max(52, size * 1);
  const mistColor = theme === "dark" ? "rgba(255,255,255,0.75)" : "rgba(0,0,0,0.5)";

  return (
    <div style={{ perspective: 900, transformStyle: "preserve-3d" }}>
      <motion.div
        style={{
          rotateX,
          rotateY,
          rotateZ,
          transformStyle: "preserve-3d",
        }}
        animate={
          shaking
            ? {
                x: [0, -6, 6, -5, 5, -3, 3, 0],
                y: [0, 3, -3, 2, -2, 0],
                rotateZ: [0, -3, 3, -2, 2, 0],
              }
            : { x: 0, y: 0, rotateZ: 0 }
        }
        transition={
          shaking ? { duration: 0.09, repeat: Infinity, ease: "easeInOut" } : { duration: 0.25 }
        }
      >
        <motion.div
          className="absolute left-1/2 rounded-full bg-black/50 blur-md"
          style={{
            width: size * 0.95,
            height: size * 0.24,
            bottom: -size * 0.08,
            x: "-50%",
            translateZ: -40,
            transformStyle: "preserve-3d",
          }}
          animate={{ opacity: shaking ? 0.75 : spraying ? 0.55 : 0.45, scale: shaking ? 1.15 : 1 }}
        />

        {spraying && (
          <>
            <motion.span
              className="pointer-events-none absolute rounded-full blur-3xl"
              style={{
                left: size * 0.55,
                top: size * 0.22,
                width: mistW * 1.3,
                height: mistH * 1.4,
                translateZ: 20,
                transformStyle: "preserve-3d",
                background: `radial-gradient(ellipse, ${mistColor} 0%, transparent 70%)`,
              }}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: [0.35, 0.7, 0.4], scale: [0.8, 1.15, 0.95] }}
              transition={{ duration: 0.28, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.span
              className="pointer-events-none absolute rounded-full blur-2xl"
              style={{
                left: size * 0.68,
                top: size * 0.3,
                width: mistW,
                height: mistH,
                translateZ: 35,
                transformStyle: "preserve-3d",
                background:
                  theme === "dark"
                    ? `radial-gradient(ellipse, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.2) 42%, transparent 75%)`
                    : `radial-gradient(ellipse, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.12) 42%, transparent 75%)`,
              }}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: [0.55, 1, 0.65], scale: [0.9, 1.1, 0.92] }}
              transition={{ duration: 0.22, repeat: Infinity, ease: "easeInOut", delay: 0.05 }}
            />
            {[0, 1, 2, 3, 4].map((i) => (
              <motion.span
                key={i}
                className="pointer-events-none absolute rounded-full"
                style={{
                  left: size * (0.72 + i * 0.04),
                  top: size * (0.26 + (i % 2) * 0.04),
                  width: 3 + (i % 3),
                  height: 3 + (i % 3),
                  background: paintColor,
                  translateZ: 40 + i * 4,
                  transformStyle: "preserve-3d",
                  boxShadow: `0 0 6px ${paintColor}`,
                }}
                initial={{ opacity: 0, x: 0, y: 0 }}
                animate={{
                  opacity: [0, 0.9, 0],
                  x: [0, 18 + i * 6],
                  y: [0, -4 + (i % 3) * 3],
                }}
                transition={{
                  duration: 0.45 + i * 0.06,
                  repeat: Infinity,
                  ease: "easeOut",
                  delay: i * 0.07,
                }}
              />
            ))}
          </>
        )}

        <motion.div style={{ translateZ: 0, transformStyle: "preserve-3d" }}>
          <CanSvg paintColor={paintColor} size={size} />
        </motion.div>

        <motion.div
          className="pointer-events-none absolute rounded-full"
          style={{
            left: size * 0.16,
            top: size * 0.52,
            width: size * 0.14,
            height: size * 0.58,
            translateZ: 18,
            transformStyle: "preserve-3d",
            background: "linear-gradient(180deg, rgba(255,255,255,0.45), transparent)",
            opacity: 0.55,
          }}
        />
      </motion.div>
    </div>
  );
}
