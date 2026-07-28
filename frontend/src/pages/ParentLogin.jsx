import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth, formatErr } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { ShieldCheck } from "lucide-react";

const BG = "https://images.pexels.com/photos/939726/pexels-photo-939726.jpeg";

export default function ParentLogin() {
  const { parentLogin } = useAuth();
  const [tripCode, setTripCode] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const trip = await parentLogin(tripCode.trim().toUpperCase(), password);
      toast.success(`Access granted for ${trip.name}`);
      nav("/parent");
    } catch (err) {
      toast.error(formatErr(err));
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-[calc(100vh-73px)] grid md:grid-cols-2 bg-background text-foreground">
      <div className="hidden md:block relative">
        <img src={BG} className="absolute inset-0 h-full w-full object-cover" alt="mountains"/>
        <div className="absolute inset-0 bg-black/40"/>
        <div className="relative z-10 h-full flex flex-col justify-end p-12 text-white">
          <span className="label-caps text-white/80">Parent Access</span>
          <h2 className="mt-3 font-display text-4xl tracking-tight max-w-md">Your child. Live, from base camp.</h2>
          <p className="text-white/70 mt-3 max-w-sm text-sm">Use the trip code and common password shared by the school or trek operator.</p>
        </div>
      </div>
      <div className="flex items-center justify-center p-6 bg-background">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5" data-testid="parent-login-form">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-[hsl(150_25%_18%)] dark:bg-[hsl(150_25%_25%)] text-white font-bold">
              GG
            </span>
            <span className="font-display text-lg font-semibold text-foreground">Parent Access</span>
          </div>
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">Trip code</Label>
            <Input data-testid="parent-trip-code" value={tripCode} onChange={e=>setTripCode(e.target.value.toUpperCase())} placeholder="MANALI2027" required className="border-border bg-card text-foreground focus-visible:ring-[hsl(150_25%_18%)]"/>
          </div>
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">Password</Label>
            <Input data-testid="parent-password" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="TREK@2027" required className="border-border bg-card text-foreground focus-visible:ring-[hsl(150_25%_18%)]"/>
          </div>
          <Button data-testid="parent-login-submit" type="submit" disabled={loading} className="w-full rounded-full h-11 bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white transition-colors">
            {loading ? "Verifying…" : "Enter portal"}
          </Button>
          <p className="text-xs text-muted-foreground text-center">
            Access automatically expires when the trip ends.
          </p>
          <div className="text-xs text-muted-foreground text-center border-t border-border pt-4">
            Staff or student? <Link to="/login" className="text-primary font-semibold hover:text-primary/80 transition-colors hover:underline">Sign in here</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
