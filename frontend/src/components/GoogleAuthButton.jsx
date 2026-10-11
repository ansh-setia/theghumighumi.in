import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth, formatErr } from "@/context/AuthContext";
import { toast } from "@/components/ui/sonner";
import { Loader2 } from "lucide-react";

export default function GoogleAuthButton({
  textType = "continue_with", // "continue_with" | "signin_with" | "signup_with"
  referralCode = "",
  onSuccess,
  className = "",
}) {
  const { googleAuth } = useAuth();
  const [loading, setLoading] = useState(false);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const containerRef = useRef(null);
  const nav = useNavigate();
  const [sp] = useSearchParams();

  const clientId = process.env.REACT_APP_GOOGLE_CLIENT_ID || "";

  const handleCredentialResponse = useCallback(
    async (response) => {
      if (!response?.credential) {
        toast.error("Google authentication failed. No credential received.");
        return;
      }
      setLoading(true);
      try {
        const cleanRef = (referralCode || "").trim();
        const data = await googleAuth({
          credential: response.credential,
          referral_code: cleanRef || undefined,
        });

        const userName = data.user?.full_name || "Adventurer";
        if (data.is_new) {
          toast.success(`Welcome to Ghumi Ghumi, ${userName}! 🎉 Account created.`);
        } else {
          toast.success(`Welcome back, ${userName}!`);
        }

        if (onSuccess) {
          onSuccess(data);
        } else {
          const next = sp.get("next");
          if (next) nav(next);
          else if (data.user?.role === "admin") nav("/admin");
          else if (data.user?.role === "trek_leader") nav("/trek-leader");
          else nav("/student");
        }
      } catch (err) {
        toast.error(formatErr(err));
      } finally {
        setLoading(false);
      }
    },
    [googleAuth, referralCode, onSuccess, sp, nav]
  );

  // Dynamically load Google script if not yet loaded from index.html
  useEffect(() => {
    if (window.google?.accounts?.id) {
      setScriptLoaded(true);
      return;
    }

    const existing = document.getElementById("google-gsi-client");
    if (existing) {
      existing.addEventListener("load", () => setScriptLoaded(true));
      return;
    }

    const script = document.createElement("script");
    script.id = "google-gsi-client";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => setScriptLoaded(true);
    document.head.appendChild(script);
  }, []);

  // Initialize & render Google button when script and clientId are available
  useEffect(() => {
    if (!scriptLoaded || !clientId || !containerRef.current) return;

    try {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleCredentialResponse,
        auto_select: false,
        cancel_on_tap_outside: true,
      });

      const isDark = document.documentElement.classList.contains("dark");
      const containerWidth = Math.min(
        containerRef.current.parentElement?.clientWidth || 360,
        400
      );

      // Clear previous renders
      containerRef.current.innerHTML = "";

      window.google.accounts.id.renderButton(containerRef.current, {
        type: "standard",
        theme: isDark ? "filled_black" : "outline",
        size: "large",
        text: textType, // "signin_with" | "signup_with" | "continue_with"
        shape: "pill",
        logo_alignment: "left",
        width: Math.max(containerWidth, 240),
      });
    } catch (err) {
      console.warn("Google button render error:", err);
    }
  }, [scriptLoaded, clientId, textType, handleCredentialResponse]);

  const buttonLabel =
    textType === "signup_with"
      ? "Sign up with Google"
      : textType === "signin_with"
      ? "Sign in with Google"
      : "Continue with Google";

  // If Client ID is not configured in environment, render a friendly styled button with helpful alert
  if (!clientId) {
    return (
      <div className={`w-full ${className}`}>
        <button
          type="button"
          onClick={() => {
            toast.info("Google Client ID Needed", {
              description:
                "Please configure REACT_APP_GOOGLE_CLIENT_ID in frontend/.env to enable live Google Sign-In.",
            });
          }}
          className="w-full flex items-center justify-center gap-3 h-11 px-4 rounded-full border border-border bg-card hover:bg-muted text-foreground font-medium text-sm transition-all shadow-xs hover:shadow-sm"
          title="Sign in with Google (Configure REACT_APP_GOOGLE_CLIENT_ID)"
        >
          <GoogleIcon />
          <span>{buttonLabel}</span>
        </button>
      </div>
    );
  }

  return (
    <div className={`w-full relative flex flex-col items-center justify-center ${className}`}>
      {loading && (
        <div className="absolute inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center z-20 rounded-full">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span className="ml-2 text-xs font-medium text-foreground">Signing in with Google…</span>
        </div>
      )}
      {/* Official Google Button Render Target */}
      <div
        ref={containerRef}
        className="w-full flex justify-center items-center min-h-[44px]"
        data-testid="google-auth-button-container"
      />
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.17 0 9.97 0 12s.45 3.83 1.25 5.42l4.03-3.15z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
      />
    </svg>
  );
}
