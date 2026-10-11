import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth, formatErr } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { UserPlus, Mail, RefreshCw, Edit2, CheckCircle2 } from "lucide-react";
import GoogleAuthButton from "@/components/GoogleAuthButton";

export default function Register() {
  const { register } = useAuth();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    contact_number: "",
    otp: "",
    referral_code: "",
  });
  const [referralInput, setReferralInput] = useState("");
  const [referralStatus, setReferralStatus] = useState(null);
  const [validatingRef, setValidatingRef] = useState(false);
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [otpPreview, setOtpPreview] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const nav = useNavigate();

  const handleApplyReferral = async () => {
    if (!referralInput.trim()) {
      setReferralStatus(null);
      setForm(prev => ({ ...prev, referral_code: "" }));
      return;
    }
    setValidatingRef(true);
    try {
      const res = await api.post("/referrals/validate", { code: referralInput.trim() });
      if (res.data && res.data.valid) {
        setReferralStatus({ valid: true, code: res.data.code, name: res.data.name });
        setForm(prev => ({ ...prev, referral_code: res.data.code }));
        toast.success("✅ Referral code applied");
      } else {
        setReferralStatus({ valid: false, message: res.data?.message || "Invalid referral code" });
        setForm(prev => ({ ...prev, referral_code: "" }));
        toast.error("❌ Invalid referral code");
      }
    } catch (err) {
      setReferralStatus({ valid: false, message: "Invalid referral code" });
      setForm(prev => ({ ...prev, referral_code: "" }));
      toast.error("❌ Invalid referral code");
    } finally {
      setValidatingRef(false);
    }
  };

  useEffect(() => {
    let timer;
    if (cooldown > 0) {
      timer = setInterval(() => setCooldown((prev) => prev - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [cooldown]);

  const cleanContactNumber = (num) => {
    if (!num) return "";
    let digits = String(num).replace(/\D/g, "");
    if (digits.length === 12 && digits.startsWith("91")) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.startsWith("0")) {
      digits = digits.slice(1);
    }
    return digits.slice(0, 10);
  };

  const sendOtp = async () => {
    if (!form.email) {
      toast.error("Please enter your email address first!");
      return;
    }
    const cleanPhone = cleanContactNumber(form.contact_number);
    if (!cleanPhone || cleanPhone.length !== 10 || !/^[6-9]\d{9}$/.test(cleanPhone)) {
      toast.error("Please enter a valid 10-digit mobile number (e.g. 9876543210)");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post("/auth/send-otp", {
        email: form.email,
        contact_number: cleanPhone
      });
      setOtpSent(true);
      setEmailSent(!!data.email_sent);
      setCooldown(30);
      toast.success(data.email_sent ? "Verification code sent to your email! (Please check your spam/junk folder if not in inbox)" : "Verification OTP generated!");
      if (data.otp_preview_dev) {
        setOtpPreview(data.otp_preview_dev);
      }
    } catch (err) {
      toast.error(formatErr(err));
    } finally {
      setLoading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const cleanPhone = cleanContactNumber(form.contact_number);
    if (!cleanPhone || cleanPhone.length !== 10 || !/^[6-9]\d{9}$/.test(cleanPhone)) {
      toast.error("Please enter a valid 10-digit mobile number");
      return;
    }
    if (!form.otp || form.otp.length < 6) {
      toast.error("Please enter the 6-digit verification code sent to your email!");
      return;
    }
    setLoading(true);
    try {
      await register({ ...form, contact_number: cleanPhone, role: "student" });
      toast.success("Account created! A welcome email has been sent to your inbox (check spam mailbox if not found).");
      nav("/student");
    } catch (err) {
      toast.error(formatErr(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-73px)] w-full bg-background text-foreground flex items-center justify-center py-16 px-6">
      <div className="w-full max-w-md bg-card border border-border rounded-xl p-8 shadow-md">
        <span className="label-caps text-muted-foreground">New Student</span>
        <h1 className="mt-2 font-display text-3xl font-semibold text-foreground">Create your account</h1>
        <p className="text-xs text-muted-foreground mt-1">
          Verify your email address via OTP code or sign up instantly with Google.
        </p>

        {/* Quick Google Sign Up */}
        <div className="mt-5 space-y-3">
          <GoogleAuthButton
            textType="signup_with"
            referralCode={referralStatus?.valid ? referralStatus.code : referralInput}
          />
          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-border"></div>
            <span className="shrink-0 mx-3 text-[11px] text-muted-foreground uppercase tracking-wider">or sign up with email</span>
            <div className="flex-grow border-t border-border"></div>
          </div>
        </div>

        {/* Spam Mailbox Notice Callout */}
        <div className="mt-3 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-[12px] text-emerald-900 dark:text-emerald-200 flex items-start gap-2 shadow-xs">
          <Mail className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <span><strong>Notice:</strong> For OTP verification code and Welcome mail, please <strong>check your spam mailbox</strong> if you don't find them in your main inbox.</span>
        </div>

        <form onSubmit={submit} className="mt-5 space-y-4" data-testid="register-form">
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">Full name</Label>
            <Input
              data-testid="reg-name"
              required
              disabled={otpSent}
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="border-border bg-card text-foreground focus-visible:ring-[hsl(150_25%_18%)]"
              placeholder="Aarav Sharma"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">Email</Label>
              {otpSent && (
                <button
                  type="button"
                  onClick={() => { setOtpSent(false); setForm({ ...form, otp: "" }); }}
                  className="text-[11px] text-primary flex items-center gap-1 hover:underline font-medium"
                >
                  <Edit2 className="h-3 w-3" /> Change email
                </button>
              )}
            </div>
            <Input
              data-testid="reg-email"
              type="email"
              required
              disabled={otpSent}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="border-border bg-card text-foreground focus-visible:ring-[hsl(150_25%_18%)]"
              placeholder="student@university.edu"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground flex justify-between items-center">
              <span>Contact number</span>
              <span className="text-[10px] text-muted-foreground lowercase">10-digit mobile number</span>
            </Label>
            <Input
              data-testid="reg-contact"
              type="tel"
              required
              disabled={otpSent}
              maxLength={10}
              value={form.contact_number}
              onChange={(e) => {
                const clean = e.target.value.replace(/\D/g, "").slice(0, 10);
                setForm({ ...form, contact_number: clean });
              }}
              className="border-border bg-card text-foreground focus-visible:ring-[hsl(150_25%_18%)]"
              placeholder="e.g. 9876543210"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">Password (min 6)</Label>
            <Input
              data-testid="reg-password"
              type="password"
              required
              minLength={6}
              disabled={otpSent}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="border-border bg-card text-foreground focus-visible:ring-[hsl(150_25%_18%)]"
            />
          </div>

          {/* Referral Code (Optional) */}
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Referral Code (Optional)</span>
            </Label>
            <div className="flex items-center gap-2">
              <Input
                data-testid="reg-referral-code"
                disabled={otpSent}
                value={referralInput}
                onChange={(e) => {
                  setReferralInput(e.target.value.toUpperCase());
                  if (referralStatus) setReferralStatus(null);
                }}
                className="border-border bg-card text-foreground font-mono uppercase tracking-wider text-xs h-10"
                placeholder="e.g. ROHAN01"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleApplyReferral}
                disabled={otpSent || validatingRef || !referralInput.trim()}
                className="h-10 px-3 text-xs font-semibold rounded-lg border-border hover:bg-muted"
                data-testid="reg-apply-referral-btn"
              >
                {validatingRef ? "Validating..." : "Apply"}
              </Button>
            </div>
            {referralStatus && (
              <div className="text-xs pt-0.5">
                {referralStatus.valid ? (
                  <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-semibold" data-testid="reg-referral-success">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> ✅ Referral code applied
                  </span>
                ) : (
                  <span className="text-rose-600 dark:text-rose-400 flex items-center gap-1 font-semibold" data-testid="reg-referral-error">
                    ❌ Invalid referral code
                  </span>
                )}
              </div>
            )}
          </div>

          {/* OTP Input Block */}
          {otpSent && (
            <div className="space-y-3 pt-3 border-t border-border animate-in fade-in duration-300">
              <div className="flex items-center justify-between">
                <Label className="text-xs uppercase tracking-wider text-primary font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Enter 6-Digit Email OTP
                </Label>
                <button
                  type="button"
                  onClick={sendOtp}
                  disabled={cooldown > 0 || loading}
                  className="text-[11px] text-primary flex items-center gap-1 hover:underline disabled:opacity-50 font-medium"
                >
                  <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
                  {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend Code"}
                </button>
              </div>

              <Input
                data-testid="reg-otp"
                required
                maxLength={6}
                value={form.otp}
                onChange={(e) => setForm({ ...form, otp: e.target.value.replace(/\D/g, "") })}
                className="border-primary bg-card text-foreground focus-visible:ring-[hsl(150_25%_18%)] font-mono text-center text-xl tracking-[0.5em] h-12"
                placeholder="000000"
              />
              <p className="text-[11px] text-muted-foreground">
                {emailSent ? (
                  <>Verification code sent to <span className="font-semibold text-foreground">{form.email}</span>. Valid for 5 minutes. <span className="text-amber-700 dark:text-amber-400 font-medium font-sans block mt-0.5">📩 Please check your spam/junk folder if not found in inbox.</span></>
                ) : (
                  <span className="text-amber-600 dark:text-amber-400 font-medium">
                    SMTP server credentials missing in backend/.env — real email was not sent. Use the Dev Code below to complete verification:
                  </span>
                )}
              </p>

              {!emailSent && otpPreview && (
                <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-md p-3 text-center text-xs text-amber-900 dark:text-amber-200 shadow-sm">
                  <div className="font-semibold mb-1 text-[11px] uppercase tracking-wider">Dev Mode Verification Code</div>
                  <span className="font-mono font-bold tracking-[0.4em] text-xl bg-background border px-3 py-1 rounded inline-block text-foreground">{otpPreview}</span>
                </div>
              )}
            </div>
          )}

          {/* Primary Action Button */}
          {!otpSent ? (
            <Button
              type="button"
              onClick={sendOtp}
              disabled={loading || !form.email || !form.full_name || !form.contact_number || form.password.length < 6}
              className="w-full rounded-full h-11 bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white transition-colors"
            >
              {loading ? "Sending OTP Code..." : <>Send Email Verification OTP <Mail className="h-4 w-4 ml-2" /></>}
            </Button>
          ) : (
            <Button
              data-testid="reg-submit"
              type="submit"
              disabled={loading || form.otp.length < 6}
              className="w-full rounded-full h-11 bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white transition-colors"
            >
              {loading ? "Verifying..." : <>Verify & Create Account <UserPlus className="h-4 w-4 ml-2" /></>}
            </Button>
          )}

          <div className="text-sm text-muted-foreground text-center pt-2">
            Already registered?{" "}
            <Link className="text-primary font-semibold hover:text-primary/80 transition-colors hover:underline" to="/login">
              Sign in
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
