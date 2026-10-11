import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth, formatErr } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { Mountain } from "lucide-react";
import GoogleAuthButton from "@/components/GoogleAuthButton";

const BG = "https://images.pexels.com/photos/2526025/pexels-photo-2526025.jpeg";

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const [sp] = useSearchParams();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const u = await login(email, password);
      toast.success(`Welcome back, ${u.full_name}`);
      const next = sp.get("next");
      if (next) nav(next);
      else if (u.role === "admin") nav("/admin");
      else if (u.role === "trek_leader") nav("/trek-leader");
      else nav("/student");
    } catch (err) {
      toast.error(formatErr(err));
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-[calc(100vh-73px)] grid md:grid-cols-2 bg-background text-foreground">
      <div className="hidden md:block relative">
        <img src={BG} className="absolute inset-0 h-full w-full object-cover" alt="camp"/>
        <div className="absolute inset-0 bg-black/40"/>
        <div className="relative z-10 h-full flex flex-col justify-end p-12 text-white">
          <span className="label-caps text-white/80">GhumiGhumi</span>
          <h2 className="mt-3 font-display text-4xl tracking-tight max-w-md">Sign in to run tomorrow's expedition.</h2>
        </div>
      </div>
      <div className="flex items-center justify-center p-6 bg-background">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5" data-testid="login-form">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-[hsl(150_25%_18%)] dark:bg-[hsl(150_25%_25%)] text-white font-bold">
              GG
            </span>
            <span className="font-display text-lg font-semibold text-foreground">Sign In</span>
          </div>

          <GoogleAuthButton textType="signin_with" />

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-border"></div>
            <span className="shrink-0 mx-3 text-[11px] text-muted-foreground uppercase tracking-wider">or sign in with email</span>
            <div className="flex-grow border-t border-border"></div>
          </div>
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">Email</Label>
            <Input data-testid="login-email" value={email} onChange={e=>setEmail(e.target.value)} type="email" required className="border-border bg-card text-foreground focus-visible:ring-[hsl(150_25%_18%)]"/>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">Password</Label>
              <Link to="/forgot-password" className="text-xs text-primary hover:underline">Forgot password?</Link>
            </div>
            <Input data-testid="login-password" value={password} onChange={e=>setPassword(e.target.value)} type="password" required className="border-border bg-card text-foreground focus-visible:ring-[hsl(150_25%_18%)]"/>
          </div>
          <Button data-testid="login-submit" type="submit" disabled={loading} className="w-full rounded-full h-11 bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white transition-colors">
            {loading ? "Signing in…" : "Sign in"}
          </Button>
          <div className="text-sm text-muted-foreground text-center">
            No account? <Link className="text-primary font-semibold hover:text-primary/80 transition-colors hover:underline" to="/register">Register as student</Link>
          </div>
          <div className="text-xs text-muted-foreground text-center border-t border-border pt-4">
            Parents don't sign up here — <Link to="/parent-login" className="text-primary font-semibold hover:text-primary/80 transition-colors hover:underline">use parent access</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
