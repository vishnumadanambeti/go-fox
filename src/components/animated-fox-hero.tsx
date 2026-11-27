import React, { memo } from 'react'

/**
 * AnimatedFoxHero — Exact GoFox Silhouette & Floating Orange Square Animation
 *
 * Built directly from the authoritative user reference artwork:
 * - Exact dark plum silhouette fox ([55, 37, 63]).
 * - Exact floating vibrant orange rounded square ([254, 146, 22]).
 * - Smooth 60 FPS GPU-accelerated motion sequence:
 *   Scene 1: Running entrance from left with organic gait physics and ground shadow.
 *   Scene 2: Natural deceleration approaching the floating orange revenue cube.
 *   Scene 3: Nose gently kisses the left face of the cube -> elastic bounce, shockwave pulse, crystal sparkles.
 *   Scene 4: Proud pause, then seamless transition into continuous loop.
 */
export const AnimatedFoxHero = memo(function AnimatedFoxHero({
  className = '',
  width = '100%',
  height = '100%',
}: {
  className?: string
  width?: string | number
  height?: string | number
}) {
  return (
    <div
      className={`relative flex items-center justify-center overflow-visible select-none ${className}`}
      style={{ width, height }}
      aria-label="GoFox exact animated silhouette character interacting with revenue cube"
    >
      <style>{`
        /* --- 4.5s Seamless Master Loop --- */
        @keyframes exactFoxRunCycle {
          0% {
            transform: translateX(-140px);
            animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
          }
          46% {
            transform: translateX(0px); /* Exact alignment where nose touches the square */
            animation-timing-function: cubic-bezier(0.33, 1, 0.68, 1);
          }
          54% {
            transform: translateX(4px); /* Gentle nose contact */
            animation-timing-function: ease-in-out;
          }
          76% {
            transform: translateX(2px); /* Confident pause / admiring the cube */
            animation-timing-function: cubic-bezier(0.55, 0, 1, 0.45);
          }
          100% {
            transform: translateX(380px); /* Exits smoothly to loop from left */
          }
        }

        /* Running Bob & Stride Weight Dynamics */
        @keyframes exactFoxBob {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          10% { transform: translateY(-7px) rotate(-1.5deg); }
          20% { transform: translateY(2px) rotate(1deg); }
          30% { transform: translateY(-6px) rotate(-1deg); }
          40% { transform: translateY(1px) rotate(0.5deg); }
          46%, 76% { transform: translateY(0px) rotate(0deg); } /* Stable standing contact */
          86% { transform: translateY(-9px) rotate(-2deg); } /* Sprint launch */
        }

        /* Ground Contact Shadow under Fox */
        @keyframes exactFoxShadow {
          0%, 100% { transform: scaleX(1) scaleY(1); opacity: 0.6; }
          10% { transform: scaleX(0.75) scaleY(0.8); opacity: 0.3; }
          20% { transform: scaleX(1.15) scaleY(1.1); opacity: 0.7; }
          30% { transform: scaleX(0.8) scaleY(0.85); opacity: 0.35; }
          46%, 76% { transform: scaleX(1.05) scaleY(1); opacity: 0.65; }
          86% { transform: scaleX(0.7) scaleY(0.75); opacity: 0.3; }
        }

        /* Floating Orange Cube Levitation & Touch Bounce */
        @keyframes exactSquareMotion {
          0%, 100% {
            transform: translateY(0px) scale(1) rotate(0deg);
          }
          26% {
            transform: translateY(-8px) scale(1.01) rotate(0.6deg);
          }
          54% {
            /* Nose contact: squash & elastic bounce */
            transform: translateY(2px) scale(0.95, 1.05) translateX(5px) rotate(-1.5deg);
          }
          60% {
            /* Elastic rebound */
            transform: translateY(-11px) scale(1.05, 0.96) translateX(2px) rotate(1deg);
          }
          68% {
            transform: translateY(-3px) scale(1.02) rotate(-0.5deg);
          }
          76% {
            transform: translateY(-6px) scale(1.01) rotate(0.4deg);
          }
        }

        /* Expanding Shockwave Glow Ring */
        @keyframes exactSquarePulse {
          0%, 52% {
            opacity: 0;
            transform: scale(0.92);
          }
          55% {
            opacity: 0.9;
            transform: scale(1.06);
          }
          70% {
            opacity: 0;
            transform: scale(1.35);
          }
          100% {
            opacity: 0;
            transform: scale(1.4);
          }
        }

        /* Crystal Sparkle Bursts */
        @keyframes shardBurst1 {
          0%, 52% { opacity: 0; transform: translate(0, 0) scale(0.2) rotate(0deg); }
          58% { opacity: 1; transform: translate(-26px, -36px) scale(1.1) rotate(45deg); }
          72% { opacity: 0.85; transform: translate(-38px, -54px) scale(0.9) rotate(90deg); }
          84%, 100% { opacity: 0; transform: translate(-45px, -66px) scale(0.3) rotate(140deg); }
        }

        @keyframes shardBurst2 {
          0%, 53% { opacity: 0; transform: translate(0, 0) scale(0.2) rotate(0deg); }
          59% { opacity: 1; transform: translate(28px, -42px) scale(1.15) rotate(-35deg); }
          73% { opacity: 0.9; transform: translate(40px, -60px) scale(1) rotate(-70deg); }
          85%, 100% { opacity: 0; transform: translate(48px, -72px) scale(0.3) rotate(-110deg); }
        }

        @keyframes shardBurst3 {
          0%, 54% { opacity: 0; transform: translate(0, 0) scale(0.2) rotate(0deg); }
          60% { opacity: 1; transform: translate(-32px, 20px) scale(1) rotate(-60deg); }
          74% { opacity: 0.8; transform: translate(-46px, 32px) scale(0.85) rotate(-120deg); }
          85%, 100% { opacity: 0; transform: translate(-55px, 40px) scale(0.3) rotate(-180deg); }
        }

        @keyframes shardBurst4 {
          0%, 53% { opacity: 0; transform: translate(0, 0) scale(0.2) rotate(0deg); }
          60% { opacity: 1; transform: translate(22px, 28px) scale(1) rotate(50deg); }
          73% { opacity: 0.8; transform: translate(32px, 42px) scale(0.85) rotate(100deg); }
          84%, 100% { opacity: 0; transform: translate(40px, 50px) scale(0.3) rotate(150deg); }
        }

        .gx-exact-run { animation: exactFoxRunCycle 4.5s cubic-bezier(0.25, 0.1, 0.25, 1) infinite; }
        .gx-exact-bob { animation: exactFoxBob 4.5s ease-in-out infinite; transform-origin: 120px 140px; }
        .gx-exact-shadow { animation: exactFoxShadow 4.5s ease-in-out infinite; transform-origin: 130px 240px; }
        .gx-exact-cube { animation: exactSquareMotion 4.5s ease-in-out infinite; transform-origin: center; }
        .gx-exact-pulse { animation: exactSquarePulse 4.5s cubic-bezier(0.16, 1, 0.3, 1) infinite; transform-origin: center; }
        .gx-exact-shard1 { animation: shardBurst1 4.5s ease-out infinite; }
        .gx-exact-shard2 { animation: shardBurst2 4.5s ease-out infinite; }
        .gx-exact-shard3 { animation: shardBurst3 4.5s ease-out infinite; }
        .gx-exact-shard4 { animation: shardBurst4 4.5s ease-out infinite; }

        @media (prefers-reduced-motion: reduce) {
          .gx-exact-run, .gx-exact-bob, .gx-exact-shadow, .gx-exact-cube, .gx-exact-pulse,
          .gx-exact-shard1, .gx-exact-shard2, .gx-exact-shard3, .gx-exact-shard4 {
            animation: none !important;
          }
          .gx-exact-run { transform: translateX(0px); }
        }
      `}</style>

      {/* Main SVG Composition (549 x 306, matching authoritative reference coordinates) */}
      <svg
        viewBox="0 0 549 306"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto max-w-[520px] overflow-visible drop-shadow-[0_12px_36px_rgba(0,0,0,0.4)]"
      >
        <defs>
          {/* Ground Runway Gradient */}
          <radialGradient id="runwayShadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(8, 14, 28, 0.55)" />
            <stop offset="65%" stopColor="rgba(8, 14, 28, 0.18)" />
            <stop offset="100%" stopColor="rgba(8, 14, 28, 0)" />
          </radialGradient>

          {/* Glowing Aura for Square */}
          <radialGradient id="squareAura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FE9216" stopOpacity="0.5" />
            <stop offset="70%" stopColor="#FE9216" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#FE9216" stopOpacity="0" />
          </radialGradient>

          <filter id="exactGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="14" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* 1. Ground Shadow Runway */}
        <ellipse cx="280" cy="270" rx="230" ry="14" fill="url(#runwayShadow)" />
        {/* Soft shadow directly below the floating orange cube */}
        <ellipse cx="328" cy="272" rx="66" ry="13" fill="url(#runwayShadow)" opacity="0.8" />

        {/* 2. The Exact Floating Orange Revenue Square */}
        <g transform="translate(254, 72)" className="gx-exact-cube">
          {/* Expanding Shockwave Ring on Contact */}
          <rect
            x="-8"
            y="-8"
            width="164"
            height="169"
            rx="32"
            fill="none"
            stroke="#FE9216"
            strokeWidth="3.5"
            className="gx-exact-pulse"
          />

          {/* Ambient Orange Glow Underlay */}
          <rect
            x="0"
            y="0"
            width="148"
            height="153"
            rx="28"
            fill="#FE9216"
            filter="url(#exactGlow)"
            opacity="0.38"
          />

          {/* Exact Extracted Orange Rounded Square Artwork */}
          <image
            href="/brand/square-exact-cropped.png"
            x="0"
            y="0"
            width="148"
            height="153"
            preserveAspectRatio="xMidYMid meet"
            className="drop-shadow-[0_12px_28px_rgba(254,146,22,0.45)]"
          />

          {/* Geometric Shards Erupting on Contact */}
          <polygon points="10,65 18,55 26,65 18,75" fill="#FFD000" className="gx-exact-shard1" />
          <polygon points="45,30 57,22 62,34 50,42" fill="#FFA033" className="gx-exact-shard2" />
          <polygon points="12,110 24,105 18,122" fill="#FF3366" className="gx-exact-shard3" />
          <polygon points="50,120 62,116 58,130" fill="#38BDF8" className="gx-exact-shard4" />
        </g>

        {/* 3. The Exact Silhouette Fox Character (Running in from Left) */}
        <g className="gx-exact-run">
          {/* Dynamic Ground Shadow Tracking Fox Stride */}
          <ellipse
            cx="135"
            cy="260"
            rx="68"
            ry="9"
            fill="url(#runwayShadow)"
            className="gx-exact-shadow"
          />

          {/* Fox Torso & Stride Bob */}
          <g className="gx-exact-bob">
            {/* The Exact Extracted Silhouette Fox Artwork */}
            <image
              href="/brand/fox-exact-cropped.png"
              x="0"
              y="120"
              width="255"
              height="145"
              preserveAspectRatio="xMidYMid meet"
              className="drop-shadow-[0_8px_20px_rgba(0,0,0,0.55)]"
            />
          </g>
        </g>
      </svg>
    </div>
  )
})
