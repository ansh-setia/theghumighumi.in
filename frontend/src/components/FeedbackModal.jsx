import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Star, Sparkles, CheckCircle2 } from "lucide-react";
import { api, formatErr } from "@/lib/api";
import { toast } from "@/components/ui/sonner";

export function FeedbackModal({ open, onOpenChange, trip, onSuccess }) {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [review, setReview] = useState("");
  const [organizationRating, setOrganizationRating] = useState(5);
  const [tripLeaderRating, setTripLeaderRating] = useState(5);
  const [safetyRating, setSafetyRating] = useState(5);
  const [experienceRating, setExperienceRating] = useState(5);
  const [likedMost, setLikedMost] = useState("");
  const [improvementSuggestion, setImprovementSuggestion] = useState("");
  const [wouldTravelAgain, setWouldTravelAgain] = useState("yes");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!review.trim()) {
      toast.error("Please write a short review sharing your experience.");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/feedback", {
        trip_id: trip.id,
        rating,
        review,
        organization_rating: organizationRating,
        trip_leader_rating: tripLeaderRating,
        safety_rating: safetyRating,
        experience_rating: experienceRating,
        liked_most: likedMost,
        improvement_suggestion: improvementSuggestion,
        would_travel_again: wouldTravelAgain,
      });

      setSubmitted(true);
      toast.success("Thank you for sharing your experience!");
      if (onSuccess) onSuccess(trip.id);
    } catch (err) {
      toast.error(formatErr(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-8 border border-border bg-card shadow-2xl space-y-6">
        {submitted ? (
          <div className="py-8 text-center space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="mx-auto w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/80 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-foreground">Thank you for travelling with us. 🎉</h2>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed max-w-md mx-auto">
                Your story for <strong>{trip?.name || "the trip"}</strong> is now part of the Ghumi Ghumi journey.
              </p>
            </div>
            <Button
              onClick={() => {
                setSubmitted(false);
                onOpenChange(false);
              }}
              className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] text-white text-xs px-8 h-11 font-semibold cursor-pointer"
            >
              Back to Dashboard
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader className="border-b border-border pb-4">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-xs uppercase tracking-wider">
                <Sparkles className="h-4 w-4 text-[#C8A977]" /> Post-Trip Experience
              </div>
              <DialogTitle className="text-xl sm:text-2xl font-bold font-display text-foreground">
                How was your {trip?.destination || "Expedition"} trip?
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Share your authentic experience for <strong>{trip?.name}</strong>. Your feedback inspires future student travelers.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* STAR RATING INTERACTIVE INPUT */}
              <div className="space-y-2 text-center bg-muted/30 p-4 rounded-2xl border border-border/50">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Overall Expedition Rating
                </Label>
                <div className="flex items-center justify-center gap-2 py-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="p-1 text-2xl transition-transform hover:scale-125 focus:outline-none cursor-pointer"
                    >
                      <Star
                        className={`h-8 w-8 ${
                          star <= (hoverRating || rating)
                            ? "fill-[#C8A977] text-[#C8A977]"
                            : "text-muted-foreground/30"
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <div className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
                  {rating === 5 && "🌟 Exceptional Adventure!"}
                  {rating === 4 && "✨ Great Experience"}
                  {rating === 3 && "👍 Good Trip"}
                  {rating === 2 && "😐 Average Experience"}
                  {rating === 1 && "👎 Needs Improvement"}
                </div>
              </div>

              {/* WRITTEN REVIEW */}
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  Write Your Story / Review <span className="text-rose-500">*</span>
                </Label>
                <Textarea
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  placeholder="Share details about the trail, stays, views, and overall vibe..."
                  rows={4}
                  required
                  className="rounded-xl border-border bg-background text-sm leading-relaxed"
                />
              </div>

              {/* CATEGORY SUB-RATINGS */}
              <div className="grid grid-cols-2 gap-4 bg-card p-4 rounded-2xl border border-border/60 text-xs">
                <div>
                  <Label className="text-[11px] text-muted-foreground font-medium">Trip Organization</Label>
                  <select
                    value={organizationRating}
                    onChange={(e) => setOrganizationRating(Number(e.target.value))}
                    className="w-full mt-1 p-2 rounded-lg border border-border bg-background text-foreground text-xs font-medium cursor-pointer"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} Stars</option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label className="text-[11px] text-muted-foreground font-medium">Trek Leader & Guides</Label>
                  <select
                    value={tripLeaderRating}
                    onChange={(e) => setTripLeaderRating(Number(e.target.value))}
                    className="w-full mt-1 p-2 rounded-lg border border-border bg-background text-foreground text-xs font-medium cursor-pointer"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} Stars</option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label className="text-[11px] text-muted-foreground font-medium">Safety & Support</Label>
                  <select
                    value={safetyRating}
                    onChange={(e) => setSafetyRating(Number(e.target.value))}
                    className="w-full mt-1 p-2 rounded-lg border border-border bg-background text-foreground text-xs font-medium cursor-pointer"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} Stars</option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label className="text-[11px] text-muted-foreground font-medium">Overall Experience</Label>
                  <select
                    value={experienceRating}
                    onChange={(e) => setExperienceRating(Number(e.target.value))}
                    className="w-full mt-1 p-2 rounded-lg border border-border bg-background text-foreground text-xs font-medium cursor-pointer"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} Stars</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* LIKED MOST & IMPROVEMENT SUGGESTIONS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">What did you like most?</Label>
                  <Input
                    value={likedMost}
                    onChange={(e) => setLikedMost(e.target.value)}
                    placeholder="e.g. Summit sunrise, campfire, friendly guides"
                    className="rounded-lg border-border text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">What could we improve?</Label>
                  <Input
                    value={improvementSuggestion}
                    onChange={(e) => setImprovementSuggestion(e.target.value)}
                    placeholder="e.g. Bus timing, lunch spread"
                    className="rounded-lg border-border text-xs"
                  />
                </div>
              </div>

              {/* WOULD TRAVEL AGAIN */}
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-foreground">Would you travel with Ghumi Ghumi again?</Label>
                <div className="flex items-center gap-3">
                  {[
                    { val: "yes", label: "Yes, Absolutely! 🙌" },
                    { val: "maybe", label: "Maybe 🤷" },
                    { val: "no", label: "No 🙁" }
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setWouldTravelAgain(opt.val)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                        wouldTravelAgain === opt.val
                          ? "bg-[hsl(150_25%_18%)] text-white border-transparent shadow-xs"
                          : "border-border bg-background text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* SUBMIT ACTIONS */}
              <div className="pt-3 flex items-center justify-end gap-3 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="rounded-full text-xs cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] text-white text-xs px-6 h-10 font-semibold cursor-pointer"
                >
                  {submitting ? "Submitting Review…" : "Submit Review Story →"}
                </Button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
