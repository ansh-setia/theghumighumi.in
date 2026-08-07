import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export function ProtectedRoute({ roles, children }) {
  const { user, ready } = useAuth();
  if (!ready) return <div className="p-10 text-center text-muted-foreground">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  const allowed = Array.isArray(roles) ? [...roles] : [];
  if (allowed.includes("admin") && !allowed.includes("superadmin")) {
    allowed.push("superadmin");
  }
  if (roles && !allowed.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export function ParentRoute({ children }) {
  const { parentTrip, ready } = useAuth();
  const hasToken = typeof window !== "undefined" && localStorage.getItem("gg_parent_token");
  if (!ready) return <div className="p-10 text-center text-muted-foreground">Loading…</div>;
  if (!parentTrip || !hasToken) return <Navigate to="/parent-login" replace />;
  return children;
}
