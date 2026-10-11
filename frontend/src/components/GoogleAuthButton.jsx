import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth, formatErr } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { toast } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Loader2, Phone, ArrowRight, ShieldCheck } from "lucide-react";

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

  // Post-Google Phone Collection State
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [pendingAuthData, setPendingAuthData] = useState(null);
  const [phoneInput, setPhoneInput] = useState("");
  const [savingPhone, setSavingPhone] = useState(false);

  const clientId = process.env.REACT_APP_GOOGLE_CLIENT_ID || "";

  const handleFinishFlow = useCallback(
    (authData) => {
      if (onSuccess) {
        onSuccess(authData);
      } else {
        const next = sp.get("next");
        if (next) nav(next);
        else if (authData?.user?.role === "admin") nav("/admin");
        else if (authData?.user?.role === "trek_leader") nav("/trek-leader");
        else nav("/student");
      }
    },
    [onSuccess, sp, nav]
  );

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

        // If the student doesn't have a contact number yet, prompt for it immediately
        if (!data.user?.contact_number && data.user?.role === "student") {
          setPendingAuthData(data);
          setShowPhoneModal(true);
          return;
        }

        handleFinishFlow(data);
      } catch (err) {
        toast.error(formatErr(err));
      } finally {
        setLoading(false);
      }
    },
    [googleAuth, referralCode, handleFinishFlow]
  );

  const handleSavePhone = async (e) => {
    e.preventDefault();
    const cleanPhone = phoneInput.replace(/\D/g, "").slice(0, 10);
    if (!cleanPhone || cleanPhone.length !== 10 || !/^[6-9]\d{9}$/.test(cleanPhone)) {
      toast.error("Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9");
      return;
    }

    setSavingPhone(true);
    try {
      await api.patch("/me/student-profile", { contact_number: cleanPhone });

      // Update user in local storage
      const stored = JSON.parse(localStorage.getItem("gg_user") || "{}");
      stored.contact_number = cleanPhone;
      localStorage.setItem("gg_user", JSON.stringify(stored));

      toast.success("Contact number saved! 🎉");
      setShowPhoneModal(false);

      if (pendingAuthData) {
        const updated = {
          ...pendingAuthData,
          user: { ...pendingAuthData.user, contact_number: cleanPhone },
        };
        handleFinishFlow(updated);
      }
    } catch (err) {
      toast.error(formatErr(err));
    } finally {
      setSavingPhone(false);
    }
  };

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

  // Fallback button if Client ID is missing in environment
  const renderFallbackButton = () => (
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

  return (
    <>
      {!clientId ? (
        renderFallbackButton()
      ) : (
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
      )}

      {/* POST-GOOGLE PHONE NUMBER COLLECTION MODAL */}
      <Dialog
        open={showPhoneModal}
        onOpenChange={(open) => {
          if (!open && !savingPhone) {
            setShowPhoneModal(false);
            handleFinishFlow(pendingAuthData);
          }
        }}
      >
        <DialogContent className="sm:max-w-md bg-card border-border shadow-xl">
          <DialogHeader>
            <div className="flex items-center gap-2.5 mb-1">
              <span className="p-2.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800">
                <Phone className="h-5 w-5 text-emerald-700 dark:text-emerald-300" />
              </span>
              <div>
                <DialogTitle className="text-xl font-display font-semibold text-foreground">
                  One Last Step! 📱
                </DialogTitle>
                <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> WhatsApp & Trip Coordination
                </div>
              </div>
            </div>
            <DialogDescription className="text-xs text-muted-foreground leading-relaxed pt-2">
              Welcome, <strong className="text-foreground">{pendingAuthData?.user?.full_name}</strong>! Please enter your 10-digit mobile number so our trek leaders can coordinate with you and add you to your trip WhatsApp group.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSavePhone} className="space-y-4 pt-2" data-testid="google-phone-form">
            <div className="space-y-1.5">
              <Label className="text-xs uppercase tracking-wider text-muted-foreground flex justify-between">
                <span>Mobile Number</span>
                <span className="text-[10px] text-muted-foreground lowercase">10 digits required</span>
              </Label>
              <div className="flex items-center gap-2">
                <span className="h-11 px-3 flex items-center justify-center rounded-lg border border-border bg-muted text-xs font-semibold text-foreground shrink-0 select-none">
                  🇮🇳 +91
                </span>
                <Input
                  data-testid="google-phone-input"
                  type="tel"
                  maxLength={10}
                  autoFocus
                  required
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  placeholder="e.g. 9876543210"
                  className="h-11 border-border bg-background text-foreground font-mono text-base tracking-widest focus-visible:ring-[hsl(150_25%_18%)]"
                />
              </div>
              <p className="text-[11px] text-muted-foreground">
                Must be an active number starting with 6, 7, 8, or 9.
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <Button
                data-testid="google-phone-submit"
                type="submit"
                disabled={savingPhone || phoneInput.length !== 10}
                className="w-full h-11 rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white font-medium transition-colors"
              >
                {savingPhone ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving number…
                  </>
                ) : (
                  <>
                    Save & Continue <ArrowRight className="h-4 w-4 ml-1.5" />
                  </>
                )}
              </Button>

              <button
                type="button"
                onClick={() => {
                  toast.info("You can add your contact number anytime from your profile tab.");
                  setShowPhoneModal(false);
                  handleFinishFlow(pendingAuthData);
                }}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors text-center py-1 hover:underline"
              >
                Skip for now →
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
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
