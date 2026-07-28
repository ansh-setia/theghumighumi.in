import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { formatErr } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { KeyRound, Mail, RefreshCw, ArrowLeft, CheckCircle2 } from "lucide-react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState(1); // 1: Send OTP, 2: Enter OTP & New Password
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [otpPreview, setOtpPreview] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const nav = useNavigate();

  useEffect(() => {
    let timer;
    if (cooldown > 0) {
      timer = setInterval(() => setCooldown((prev) => prev - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    if (!email) {
      toast.error("Please enter your registered email address");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      setStep(2);
      setEmailSent(!!data.email_sent);
      setCooldown(30);
      toast.success(data.email_sent ? "Password reset OTP sent to your email! (Please check your spam/junk folder if not in inbox)" : "Reset OTP code generated!");
      if (data.otp_preview_dev) {
        setOtpPreview(data.otp_preview_dev);
      }
    } catch (err) {
      toast.error(formatErr(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!otp || otp.length < 6) {
      toast.error("Please enter the 6-digit OTP code received on your email");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters long");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post("/auth/reset-password", {
        email,
        otp,
        new_password: newPassword,
      });
      toast.success(data.message || "Password reset successfully!");
      nav("/login");
    } catch (err) {
      toast.error(formatErr(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-73px)] w-full bg-background text-foreground flex items-center justify-center py-16 px-6">
      <div className="w-full max-w-md bg-card border border-border rounded-xl p-8 shadow-md">
        <Link to="/login" className="inline-flex items-center text-xs text-muted-foreground hover:text-primary mb-4 transition-colors">
          <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back to Sign In
        </Link>
        
        <div className="flex items-center gap-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-[hsl(150_25%_18%)] dark:bg-[hsl(150_25%_25%)] text-white font-bold">
            <KeyRound className="h-5 w-5" />
          </span>
          <h1 className="font-display text-2xl font-semibold text-foreground">Reset Password</h1>
        </div>

        <p className="text-xs text-muted-foreground mt-2">
          {step === 1
            ? "Enter your registered email address to receive a 6-digit verification code."
            : `Enter the code sent to ${email} and your new password.`}
        </p>

        {/* Spam Mailbox Notice Callout */}
        <div className="mt-3 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-[12px] text-emerald-900 dark:text-emerald-200 flex items-start gap-2 shadow-xs">
          <Mail className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <span><strong>Notice:</strong> If you don't find the OTP email in your primary inbox, please <strong>check your spam / junk folder</strong>.</span>
        </div>

        {step === 1 ? (
          <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">Registered Email</Label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="border-border bg-card text-foreground focus-visible:ring-[hsl(150_25%_18%)]"
                placeholder="student@university.edu"
              />
            </div>

            <Button
              type="submit"
              disabled={loading || !email}
              className="w-full rounded-full h-11 bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white transition-colors"
            >
              {loading ? "Sending OTP..." : <>Send Reset OTP <Mail className="h-4 w-4 ml-2" /></>}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="mt-5 space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs uppercase tracking-wider text-primary font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Enter 6-Digit Email OTP
                </Label>
                <button
                  type="button"
                  onClick={() => handleSendOtp()}
                  disabled={cooldown > 0 || loading}
                  className="text-[11px] text-primary flex items-center gap-1 hover:underline disabled:opacity-50 font-medium"
                >
                  <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
                  {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend Code"}
                </button>
              </div>

              <Input
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                className="border-primary bg-card text-foreground focus-visible:ring-[hsl(150_25%_18%)] font-mono text-center text-xl tracking-[0.5em] h-12"
                placeholder="000000"
              />
              <p className="text-[11px] text-muted-foreground">
                {emailSent ? (
                  <>Verification code sent to <span className="font-semibold text-foreground">{email}</span>. Valid for 5 minutes. <span className="text-amber-700 dark:text-amber-400 font-medium font-sans block mt-0.5">📩 Please check your spam/junk folder if not in inbox.</span></>
                ) : (
                  <span className="text-amber-600 dark:text-amber-400 font-medium">
                    SMTP server credentials missing in backend/.env — real email was not sent. Use the Dev Code below to reset password:
                  </span>
                )}
              </p>
            </div>

            {otpPreview && (
              <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-md p-3 text-center text-xs text-amber-900 dark:text-amber-200 shadow-sm">
                <div className="font-semibold mb-1 text-[11px] uppercase tracking-wider">Dev Mode Reset Code</div>
                <span className="font-mono font-bold tracking-[0.4em] text-xl bg-background border px-3 py-1 rounded inline-block text-foreground">{otpPreview}</span>
              </div>
            )}

            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">New Password (min 6 chars)</Label>
              <Input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="border-border bg-card text-foreground focus-visible:ring-[hsl(150_25%_18%)]"
                placeholder="••••••••"
              />
            </div>

            <Button
              type="submit"
              disabled={loading || otp.length < 6 || newPassword.length < 6}
              className="w-full rounded-full h-11 bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white transition-colors"
            >
              {loading ? "Updating Password..." : "Reset Password"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
