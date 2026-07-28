import { useNavigate } from "react-router-dom";

export default function AnnouncementBanner() {
  const navigate = useNavigate();

  return (
    <div
      onClick={() => navigate("/membership")}
      data-testid="announcement-banner"
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          navigate("/membership");
        }
      }}
      className="relative w-full h-[42px] bg-[#1E3A29] hover:bg-[#163021] text-[#F8F6F2] text-[14px] font-medium tracking-[0.2px] flex items-center justify-center cursor-pointer transition-colors duration-250 border-none shadow-none overflow-hidden select-none px-4"
    >
      {/* Subtle shine sweep animation */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-white/15 to-transparent animate-shine-sweep" />
      </div>

      {/* Static Banner Text */}
      <span className="relative z-10 truncate max-w-full text-center">
        🎟 Limited-Time Offer • Register Today &amp; Claim Your Free Ghumi Ghumi Membership →
      </span>
    </div>
  );
}
