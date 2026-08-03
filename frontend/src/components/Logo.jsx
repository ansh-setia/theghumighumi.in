export default function Logo({ className = "h-10 w-10", ...props }) {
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
          <stop offset="50%" stopColor="#00E5A3" />
          <stop offset="100%" stopColor="#00F5A0" />
        </linearGradient>
      </defs>
      <g
        fill="none"
        stroke="url(#gg-logo-react-gradient)"
        strokeWidth="28"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Outer G Circle Arc */}
        <path d="M 310 135 A 185 185 0 1 0 360 335 L 265 335" />
        
        {/* Mountain Peaks */}
        <path d="M 110 300 L 175 245 L 240 200 L 315 270" />
        <path d="M 175 245 L 220 278" />
        
        {/* Flowing Winding River S-Curve */}
        <path d="M 235 250 C 185 265 180 305 235 320 C 290 335 175 415 155 385 C 140 365 210 430 285 420" />
      </g>
    </svg>
  );
}
