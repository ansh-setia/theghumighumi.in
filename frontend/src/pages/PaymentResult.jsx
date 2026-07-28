import { useEffect, useRef, useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { api, inr } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";

export default function PaymentResult({ success }) {
  const [sp] = useSearchParams();
  const sessionId = sp.get("session_id");
  const [status, setStatus] = useState("checking");
  const [record, setRecord] = useState(null);
  const attempts = useRef(0);
  const nav = useNavigate();

  useEffect(() => {
    if (!success) return;
    if (!sessionId) { setStatus("failed"); return; }
    let cancelled = false;

    const poll = async () => {
      if (cancelled) return;
      attempts.current += 1;
      try {
        const { data } = await api.get(`/payments/status/${sessionId}`);
        setRecord(data);
        if (data.payment_status === "paid") { setStatus("paid"); return; }
        if (["expired","failed"].includes(data.payment_status)) { setStatus("failed"); return; }
      } catch { /* keep polling */ }
      if (attempts.current > 12) { setStatus("timeout"); return; }
      setTimeout(poll, 2000);
    };
    poll();
    return () => { cancelled = true; };
  }, [success, sessionId]);

  if (!success) {
    return (
      <div className="w-full bg-background text-foreground min-h-[calc(100vh-73px)] flex items-center justify-center py-24 px-6">
        <div className="w-full max-w-md bg-card border border-border rounded-md p-8 text-center shadow-sm">
          <XCircle className="h-14 w-14 text-destructive mx-auto"/>
          <h1 className="mt-4 font-display text-3xl font-semibold text-foreground">Payment cancelled</h1>
          <p className="text-muted-foreground mt-2">No worries — your seat is still available.</p>
          <Button data-testid="back-to-trips-cancel" onClick={() => nav("/trips")} className="mt-6 rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white px-6 transition-colors">Back to trips</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-background text-foreground min-h-[calc(100vh-73px)] flex items-center justify-center py-24 px-6">
      <div className="w-full max-w-md bg-card border border-border rounded-md p-8 text-center shadow-sm">
        {status === "checking" && (
          <>
            <Loader2 className="h-14 w-14 text-[hsl(150_25%_18%)] animate-spin mx-auto"/>
            <h1 className="mt-4 font-display text-3xl font-semibold text-foreground">Confirming payment…</h1>
            <p className="text-muted-foreground mt-2">Hang tight for a few seconds.</p>
          </>
        )}
        {status === "paid" && (
          <>
            <CheckCircle2 className="h-14 w-14 text-[hsl(150_25%_18%)] mx-auto"/>
            <h1 className="mt-4 font-display text-3xl font-semibold text-foreground">You're enrolled!</h1>
            <p className="text-muted-foreground mt-2">
              {record?.amount ? `${inr(record.amount)} charged. ` : ""}
              You've been added to the trip roster.
            </p>
            <div className="mt-6 flex gap-3 justify-center">
              <Button data-testid="paid-view-dashboard" onClick={() => nav("/student")} className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white px-6 transition-colors">Go to dashboard</Button>
              {record?.trip_id && <Link to={`/trips/${record.trip_id}`}>
                <Button variant="outline" className="rounded-full border-border text-foreground hover:bg-accent px-6 transition-colors">View trip</Button>
              </Link>}
            </div>
          </>
        )}
        {status === "failed" && (
          <>
            <XCircle className="h-14 w-14 text-destructive mx-auto"/>
            <h1 className="mt-4 font-display text-3xl font-semibold text-foreground">Payment failed</h1>
            <Button data-testid="retry-book" onClick={() => nav("/trips")} className="mt-6 rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white px-6 transition-colors">Try again</Button>
          </>
        )}
        {status === "timeout" && (
          <>
            <Loader2 className="h-14 w-14 text-muted-foreground mx-auto"/>
            <h1 className="mt-4 font-display text-3xl font-semibold text-foreground">Still processing</h1>
            <p className="text-muted-foreground mt-2">Your payment is being finalised. Check your dashboard in a minute.</p>
            <Button data-testid="timeout-dashboard" onClick={() => nav("/student")} className="mt-6 rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white px-6 transition-colors">Go to dashboard</Button>
          </>
        )}
      </div>
    </div>
  );
}
