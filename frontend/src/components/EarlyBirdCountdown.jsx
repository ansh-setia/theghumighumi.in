import { useEffect, useState } from "react";
import { getCountdownTime } from "@/lib/earlyBird";
import { Clock, Sparkles } from "lucide-react";

export default function EarlyBirdCountdown({ offerEnd, variant = "default", className = "" }) {
  const [timeLeft, setTimeLeft] = useState(() => getCountdownTime(offerEnd));

  useEffect(() => {
    if (!offerEnd) return;

    const interval = setInterval(() => {
      const remaining = getCountdownTime(offerEnd);
      setTimeLeft(remaining);
      if (!remaining) clearInterval(interval);
    }, 1000);

    return () => clearInterval(interval);
  }, [offerEnd]);

  if (!timeLeft) return null;

  if (variant === "sentence" || variant === "minimal") {
    return (
      <div className={`text-xs text-muted-foreground font-medium ${className}`}>
        Early Bird ends in{" "}
        <span className="font-semibold text-foreground">
          {timeLeft.days > 0 && `${timeLeft.days}d `}
          {timeLeft.hours}h {timeLeft.mins}m {timeLeft.secs}s
        </span>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[hsl(150_25%_18%)] text-white text-xs font-semibold shadow-xs ${className}`}>
      <Sparkles className="h-3.5 w-3.5 text-emerald-400 animate-pulse" />
      <span className="tracking-wide uppercase text-[10px] font-bold">Early Bird Ends In</span>
      <span className="font-mono text-xs font-bold text-amber-300">
        {timeLeft.days > 0 && `${timeLeft.days}d `}
        {timeLeft.hours}h {timeLeft.mins}m {timeLeft.secs}s
      </span>
    </div>
  );
}
