interface FoxLogoProps {
  className?: string;
}

/**
 * Custom orange fox emblem inspired by classic browser fox geometry:
 * a sweeping amber-orange tail and silhouette curling around a deep midnight sphere.
 */
export default function FoxLogo({ className = "h-28 w-28" }: FoxLogoProps) {
  return (
    <svg
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Camfox orange fox emblem"
      className={className}
    >
      <defs>
        <radialGradient id="camfox-globe" cx="42%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#3f3f46" />
          <stop offset="55%" stopColor="#18181b" />
          <stop offset="100%" stopColor="#09090b" />
        </radialGradient>
        <linearGradient id="camfox-tail-outer" x1="18" y1="26" x2="112" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="45%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#c2410c" />
        </linearGradient>
        <linearGradient id="camfox-tail-inner" x1="40" y1="20" x2="96" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="55%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
        <linearGradient id="camfox-head" x1="72" y1="20" x2="108" y2="68" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fdba74" />
          <stop offset="55%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
      </defs>

      {/* Inner nocturnal globe */}
      <circle cx="64" cy="66" r="38" fill="url(#camfox-globe)" />
      <circle cx="64" cy="66" r="38" stroke="#27272a" strokeWidth="1.5" />

      {/* Subtle warm atmospheric highlight on globe */}
      <path
        d="M44 40C52 34 64 33 74 37C63 39 53 45 46 55C40 49 40 43 44 40Z"
        fill="#f97316"
        fillOpacity="0.16"
      />

      {/* Sweeping outer fox tail wrapping left & bottom */}
      <path
        d="M49 20C27 29 14 52 17 77C20 101 41 118 67 117C92 116 111 97 113 72C114 59 109 47 101 39C103 52 99 67 88 78C76 90 58 94 44 85C31 76 28 57 36 42C41 33 48 27 56 24C53 21 51 20 49 20Z"
        fill="url(#camfox-tail-outer)"
      />

      {/* Secondary layered flame curve on tail tip */}
      <path
        d="M27 50C22 65 25 83 37 95C50 107 70 109 86 98C96 91 102 80 104 68C97 79 84 87 69 87C52 87 38 75 36 59C35 53 36 47 38 42C33 44 29 47 27 50Z"
        fill="url(#camfox-tail-inner)"
        fillOpacity="0.88"
      />

      {/* Fox shoulder & curled torso */}
      <path
        d="M66 36C79 34 94 41 102 54C108 64 108 77 101 87C97 93 90 98 83 101C92 91 95 77 89 65C84 55 74 49 62 50C60 44 62 39 66 36Z"
        fill="url(#camfox-head)"
      />

      {/* Fox head, pointed ears, and snout */}
      <path
        d="M68 20L76 34C82 32 88 33 93 36L101 23L103 42C107 48 107 56 102 62C96 68 86 70 78 66C70 62 65 53 66 44L68 20Z"
        fill="url(#camfox-head)"
      />

      {/* Cream-amber cheek & snout accent */}
      <path
        d="M78 48C84 45 92 47 97 53C99 56 99 60 96 63C90 66 82 65 77 60C74 56 74 51 78 48Z"
        fill="#fed7aa"
        fillOpacity="0.92"
      />

      {/* Dark nose tip */}
      <circle cx="96" cy="56" r="2.6" fill="#18181b" />
    </svg>
  );
}
