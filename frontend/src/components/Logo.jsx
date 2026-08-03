export default function Logo({ className = "h-8 w-8", ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 500 500"
      className={className}
      {...props}
    >
      <defs>
        <linearGradient id="gg-logo-react-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00F2FE" />
          <stop offset="60%" stopColor="#00E5A3" />
          <stop offset="100%" stopColor="#00F5A0" />
        </linearGradient>
      </defs>
      <g
        fill="none"
        stroke="url(#gg-logo-react-gradient)"
        strokeWidth="24"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Outer G Circle Arc */}
        <path d="M 305 145 A 175 175 0 1 0 350 330 L 270 330" />
        
        {/* Mountain Peaks */}
        <path d="M 120 295 L 180 250 L 240 210 L 305 270" />
        <path d="M 180 250 L 220 280" />
        
        {/* Flowing Winding River S-Curve */}
        <path d="M 235 255 C 190 270 185 305 235 320 C 285 335 180 410 160 380 C 145 360 210 425 280 415" />
      </g>
    </svg>
  );
}
