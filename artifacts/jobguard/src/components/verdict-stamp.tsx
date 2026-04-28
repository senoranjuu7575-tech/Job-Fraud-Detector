import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface VerdictStampProps {
  verdict: "fake" | "safe";
  className?: string;
  size?: number;
}

export function VerdictStamp({ verdict, className, size = 140 }: VerdictStampProps) {
  const isFake = verdict === "fake";
  const fillId = `stamp-fill-${verdict}`;

  // Color used for stroke + fill
  const color = isFake ? "#ef4444" : "#10b981";
  const accent = isFake ? "#fca5a5" : "#6ee7b7";
  const mainText = isFake ? "FAKE" : "VERIFIED";
  const subText = isFake ? "DO NOT APPLY" : "SAFE TO APPLY";
  const arcText = isFake
    ? "★ FRAUD DETECTED ★ FRAUD DETECTED ★ FRAUD DETECTED ★"
    : "★ JOBGUARD AI ★ JOBGUARD AI ★ JOBGUARD AI ★";

  return (
    <motion.div
      initial={{ scale: 0, rotate: isFake ? -30 : 15, opacity: 0 }}
      animate={{ scale: 1, rotate: isFake ? -12 : 8, opacity: 0.95 }}
      transition={{
        type: "spring",
        stiffness: 200,
        damping: 12,
        delay: 0.2,
      }}
      className={cn("pointer-events-none select-none drop-shadow-[0_0_20px_rgba(0,0,0,0.4)]", className)}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 200 200"
        width="100%"
        height="100%"
        style={{
          filter: `drop-shadow(0 2px 4px ${color}44)`,
        }}
      >
        <defs>
          {/* Subtle inner texture so it looks like an inked stamp */}
          <pattern
            id={fillId}
            x="0"
            y="0"
            width="3"
            height="3"
            patternUnits="userSpaceOnUse"
          >
            <rect width="3" height="3" fill={color} fillOpacity="0.08" />
            <circle cx="1.5" cy="1.5" r="0.4" fill={color} fillOpacity="0.35" />
          </pattern>

          <path
            id={`arc-${verdict}`}
            d="M 100,100 m -78,0 a 78,78 0 1,1 156,0 a 78,78 0 1,1 -156,0"
            fill="none"
          />
        </defs>

        {/* Outer ring */}
        <circle
          cx="100"
          cy="100"
          r="92"
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeOpacity="0.85"
        />
        <circle
          cx="100"
          cy="100"
          r="86"
          fill="none"
          stroke={color}
          strokeWidth="1.5"
          strokeOpacity="0.6"
        />
        {/* Faint paper-ink texture inside */}
        <circle cx="100" cy="100" r="84" fill={`url(#${fillId})`} />

        {/* Arc text around the perimeter */}
        <text
          fill={color}
          fillOpacity="0.85"
          fontSize="11"
          fontWeight="800"
          letterSpacing="2"
          fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
        >
          <textPath href={`#arc-${verdict}`} startOffset="0">
            {arcText}
          </textPath>
        </text>

        {/* Inner ring */}
        <circle
          cx="100"
          cy="100"
          r="60"
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeOpacity="0.85"
        />

        {/* Decorative star/check above the main text */}
        {isFake ? (
          <g transform="translate(100,72)" fill={color} fillOpacity="0.9">
            <path d="M 0,-12 L 3,-4 L 12,-4 L 5,2 L 8,11 L 0,5 L -8,11 L -5,2 L -12,-4 L -3,-4 Z" />
          </g>
        ) : (
          <g transform="translate(100,72)" fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M -10,0 L -3,7 L 11,-9" />
          </g>
        )}

        {/* Main verdict text */}
        <text
          x="100"
          y="118"
          textAnchor="middle"
          fill={color}
          fontSize={isFake ? "32" : "26"}
          fontWeight="900"
          letterSpacing="2"
          fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
        >
          {mainText}
        </text>

        {/* Sub text */}
        <text
          x="100"
          y="138"
          textAnchor="middle"
          fill={accent}
          fontSize="9"
          fontWeight="700"
          letterSpacing="2"
          fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
        >
          {subText}
        </text>

        {/* Small dashes at the bottom */}
        <line x1="60" y1="155" x2="140" y2="155" stroke={color} strokeWidth="1" strokeOpacity="0.6" strokeDasharray="2 3" />
      </svg>
    </motion.div>
  );
}
