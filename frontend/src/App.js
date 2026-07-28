import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import AnnouncementBanner from "@/components/AnnouncementBanner";
import TopNav from "@/components/TopNav";
import { ProtectedRoute, ParentRoute } from "@/components/ProtectedRoute";
import Home from "@/pages/Home";
import TripsList from "@/pages/TripsList";
import TripDetail from "@/pages/TripDetail";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import ForgotPassword from "@/pages/ForgotPassword";
import ParentLogin from "@/pages/ParentLogin";
import PaymentResult from "@/pages/PaymentResult";
import StudentDashboard from "@/pages/dashboards/StudentDashboard";
import TrekLeaderDashboard from "@/pages/dashboards/TrekLeaderDashboard";
import ParentDashboard from "@/pages/dashboards/ParentDashboard";
import AdminDashboard from "@/pages/dashboards/AdminDashboard";
import BlogDetail from "@/pages/BlogDetail";
import Membership from "@/pages/Membership";
import Contact from "@/pages/Contact";
import PrivacyPolicy from "@/pages/PrivacyPolicy";
import TermsOfService from "@/pages/TermsOfService";
import ScrollToTop from "@/components/ScrollToTop";
import "@/App.css";

function Shell() {
  return (
    <>
      <ScrollToTop />
      <div className="sticky top-0 z-50">
        <AnnouncementBanner />
        <TopNav />
      </div>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/trips" element={<TripsList />} />
          <Route path="/trips/:id" element={<TripDetail />} />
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
