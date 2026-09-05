import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/context/AuthContext";
import AnnouncementBanner from "@/components/AnnouncementBanner";
import TopNav from "@/components/TopNav";
import { ProtectedRoute, ParentRoute } from "@/components/ProtectedRoute";
import Home from "@/pages/Home";
import ScrollToTop from "@/components/ScrollToTop";
import PageSkeleton from "@/components/PageSkeleton";
import "@/App.css";

// Lazy-load all non-homepage pages for lightweight initial bundle (<200KB)
const TripsList = lazy(() => import("@/pages/TripsList"));
const TripDetail = lazy(() => import("@/pages/TripDetail"));
const Login = lazy(() => import("@/pages/Login"));
const Register = lazy(() => import("@/pages/Register"));
const ForgotPassword = lazy(() => import("@/pages/ForgotPassword"));
const ParentLogin = lazy(() => import("@/pages/ParentLogin"));
const PaymentResult = lazy(() => import("@/pages/PaymentResult"));
const StudentDashboard = lazy(() => import("@/pages/dashboards/StudentDashboard"));
const TrekLeaderDashboard = lazy(() => import("@/pages/dashboards/TrekLeaderDashboard"));
const ParentDashboard = lazy(() => import("@/pages/dashboards/ParentDashboard"));
const AdminDashboard = lazy(() => import("@/pages/dashboards/AdminDashboard"));
const BlogDetail = lazy(() => import("@/pages/BlogDetail"));
const Membership = lazy(() => import("@/pages/Membership"));
const Contact = lazy(() => import("@/pages/Contact"));
const PrivacyPolicy = lazy(() => import("@/pages/PrivacyPolicy"));
const TermsOfService = lazy(() => import("@/pages/TermsOfService"));
const Safety = lazy(() => import("@/pages/Safety"));

function Shell() {
  return (
    <>
      <ScrollToTop />
      <div className="sticky top-0 z-50">
        <AnnouncementBanner />
        <TopNav />
      </div>
      <main>
        <Suspense fallback={<PageSkeleton />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/trips" element={<TripsList />} />
            <Route path="/trips/:id" element={<TripDetail />} />
            <Route path="/safety" element={<Safety />} />
            <Route path="/parent-safety" element={<Safety />} />
            <Route path="/blog/:id" element={<BlogDetail />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms-of-service" element={<TermsOfService />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/parent-login" element={<ParentLogin />} />
            <Route path="/membership" element={<Membership />} />
            <Route path="/payment/success" element={<PaymentResult success={true} />} />
            <Route path="/payment/cancel" element={<PaymentResult success={false} />} />
            <Route path="/student" element={<ProtectedRoute roles={["student"]}><StudentDashboard /></ProtectedRoute>} />
            <Route path="/trek-leader" element={<ProtectedRoute roles={["trek_leader"]}><TrekLeaderDashboard /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/parent" element={<ParentRoute><ParentDashboard /></ParentRoute>} />
          </Routes>
        </Suspense>
      </main>
      <Toaster position="top-right" richColors />
    </>
  );
}

export default function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <AuthProvider>
          <Shell />
        </AuthProvider>
      </BrowserRouter>
    </div>
  );
}
