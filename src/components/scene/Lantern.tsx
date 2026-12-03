export default function Lantern({
  className = 'h-20 w-16',
}: {
  className?: string;
}): React.ReactNode {
  return (
    <svg
      viewBox="0 0 64 80"
      className={`${className} animate-[gh-float_3.2s_ease-in-out_infinite] motion-reduce:animate-none`}
      aria-hidden
    >
      <defs>
        <radialGradient id="glow" cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor="#ffcf7a" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ff9d4d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe7a8" />
          <stop offset="60%" stopColor="#ffb25e" />
          <stop offset="100%" stopColor="#ff8a3d" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="42" r="32" fill="url(#glow)" />
      <path d="M14 20 Q32 13 50 20 L44 62 Q32 66 20 62 Z" fill="url(#body)" />
      <ellipse cx="32" cy="56" rx="6" ry="4" fill="#fffbe6" opacity="0.9" />
    </svg>
  );
}
