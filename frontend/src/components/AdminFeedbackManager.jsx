import { useEffect, useState, useCallback } from "react";
import { api, formatErr } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/sonner";
import { Star, CheckCircle, XCircle, Sparkles, MessageSquare, ThumbsUp, Filter, RefreshCw } from "lucide-react";

export default function AdminFeedbackManager() {
  const [feedbacks, setFeedbacks] = useState([]);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterRating, setFilterRating] = useState("all");
  const [loading, setLoading] = useState(true);
  const [editingResponseId, setEditingResponseId] = useState(null);
  const [responseText, setResponseText] = useState("");

  const loadFeedbacks = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/feedback");
      setFeedbacks(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(formatErr(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeedbacks();
  }, [loadFeedbacks]);

  const moderateFeedback = async (id, patch) => {
    try {
      await api.patch(`/admin/feedback/${id}`, patch);
      toast.success("Feedback status updated");
      loadFeedbacks();
    } catch (err) {
      toast.error(formatErr(err));
    }
  };

  const handleSaveResponse = async (id) => {
    try {
      await api.patch(`/admin/feedback/${id}`, { admin_response: responseText });
      toast.success("Admin response saved");
      setEditingResponseId(null);
      setResponseText("");
      loadFeedbacks();
    } catch (err) {
      toast.error(formatErr(err));
    }
  };

  const filtered = feedbacks.filter((f) => {
    if (filterStatus !== "all" && f.status !== filterStatus) return false;
    if (filterRating !== "all" && f.rating !== Number(filterRating)) return false;
    return true;
  });

  const pendingCount = feedbacks.filter((f) => f.status === "pending").length;
  const approvedCount = feedbacks.filter((f) => f.status === "approved").length;
  const featuredCount = feedbacks.filter((f) => f.is_featured).length;

  return (
    <div className="space-y-6">
      {/* STATS HEADER */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card className="bg-card border border-border p-4 rounded-2xl shadow-xs">
          <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Total Submissions</div>
          <div className="font-display text-2xl font-bold mt-1 text-foreground">{feedbacks.length}</div>
        </Card>
        <Card className="bg-card border border-amber-500/30 bg-amber-500/5 p-4 rounded-2xl shadow-xs">
          <div className="text-xs text-amber-700 dark:text-amber-300 font-medium uppercase tracking-wider">Pending Approval</div>
          <div className="font-display text-2xl font-bold mt-1 text-amber-900 dark:text-amber-200">{pendingCount}</div>
        </Card>
        <Card className="bg-card border border-emerald-500/30 bg-emerald-500/5 p-4 rounded-2xl shadow-xs">
          <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium uppercase tracking-wider">Approved & Published</div>
          <div className="font-display text-2xl font-bold mt-1 text-emerald-900 dark:text-emerald-200">{approvedCount}</div>
        </Card>
        <Card className="bg-card border border-amber-400/30 bg-amber-400/5 p-4 rounded-2xl shadow-xs">
          <div className="text-xs text-[#C8A977] font-medium uppercase tracking-wider">Featured on Home</div>
          <div className="font-display text-2xl font-bold mt-1 text-[#C8A977]">{featuredCount}</div>
        </Card>
      </div>

      {/* FILTER STRIP */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-muted/40 p-4 rounded-2xl border border-border">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5" /> Filters:
          </span>

          <div className="flex items-center gap-1 bg-background p-1 rounded-full border border-border text-xs">
            {["all", "pending", "approved", "rejected"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1 rounded-full capitalize font-medium transition-all cursor-pointer ${
                  filterStatus === st
                    ? "bg-[hsl(150_25%_18%)] text-white shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <select
            value={filterRating}
            onChange={(e) => setFilterRating(e.target.value)}
            className="p-1.5 px-3 rounded-full border border-border bg-background text-xs font-medium text-foreground cursor-pointer"
          >
            <option value="all">All Ratings (1-5★)</option>
            <option value="5">5 Stars Only</option>
            <option value="4">4 Stars Only</option>
            <option value="3">3 Stars Only</option>
            <option value="2">2 Stars Only</option>
            <option value="1">1 Star Only</option>
          </select>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadFeedbacks}
          className="rounded-full text-xs gap-1.5 cursor-pointer shrink-0"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Reviews
        </Button>
      </div>

      {/* REVIEWS LIST */}
      {loading ? (
        <div className="p-12 text-center text-muted-foreground animate-pulse text-sm">
          Loading traveller feedback submissions...
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-12 text-center text-muted-foreground rounded-2xl border-dashed">
          No feedback entries matching the selected filter criteria.
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <Card
              key={item.id}
              className={`border transition-all rounded-2xl ${
                item.status === "pending"
                  ? "border-amber-500/40 bg-amber-500/5"
                  : item.status === "approved"
                  ? "border-emerald-500/30 bg-card"
                  : "border-border opacity-70 bg-card"
              }`}
            >
              <CardContent className="p-5 sm:p-6 space-y-4">
                {/* HEADER & BADGES */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/50 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-base text-foreground">{item.user_name}</span>
                      <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-[10px]">
                        Verified Traveler
                      </Badge>
                      {item.is_featured && (
                        <Badge className="bg-[#C8A977]/20 text-[#C8A977] border border-[#C8A977]/40 text-[10px]">
                          ⭐ Featured on Home
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5 font-medium">
                      {item.trip_name} ({item.trip_destination}) · {new Date(item.created_at).toLocaleDateString("en-IN")}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center text-[#C8A977]">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-4 w-4 ${star <= item.rating ? "fill-[#C8A977]" : "text-muted-foreground/20"}`}
                        />
                      ))}
                      <span className="ml-1.5 font-bold text-sm text-foreground">{item.rating}.0</span>
                    </div>

                    <Badge
                      className={`capitalize text-xs px-2.5 py-0.5 ${
                        item.status === "approved"
                          ? "bg-emerald-600 text-white"
                          : item.status === "pending"
                          ? "bg-amber-500 text-white"
                          : "bg-rose-600 text-white"
                      }`}
                    >
                      {item.status}
                    </Badge>
                  </div>
                </div>

                {/* WRITTEN REVIEW TEXT */}
                <p className="text-sm text-foreground/90 leading-relaxed font-normal italic bg-muted/20 p-3 rounded-xl border border-border/40">
                  "{item.review}"
                </p>

                {/* SUB-RATINGS & HIGHLIGHTS */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-muted-foreground bg-card p-3 rounded-xl border border-border/40">
                  <div>Org: <span className="font-semibold text-foreground">{item.organization_rating || 5}★</span></div>
                  <div>Leader: <span className="font-semibold text-foreground">{item.trip_leader_rating || 5}★</span></div>
                  <div>Safety: <span className="font-semibold text-foreground">{item.safety_rating || 5}★</span></div>
                  <div>Experience: <span className="font-semibold text-foreground">{item.experience_rating || 5}★</span></div>
                </div>

                {(item.liked_most || item.improvement_suggestion) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {item.liked_most && (
                      <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-900 dark:text-emerald-200 border border-emerald-500/20">
                        <strong>Liked Most:</strong> {item.liked_most}
                      </div>
                    )}
                    {item.improvement_suggestion && (
                      <div className="p-2.5 rounded-lg bg-amber-500/10 text-amber-900 dark:text-amber-200 border border-amber-500/20">
                        <strong>Improvement:</strong> {item.improvement_suggestion}
                      </div>
                    )}
                  </div>
                )}

                {/* ADMIN RESPONSE DISPLAY / EDIT */}
                {item.admin_response ? (
                  <div className="p-3 rounded-xl bg-primary/10 border border-primary/30 text-xs space-y-1">
                    <div className="font-bold text-primary flex items-center justify-between">
                      <span>💬 Admin Response:</span>
                      <button
                        onClick={() => {
                          setEditingResponseId(item.id);
                          setResponseText(item.admin_response);
                        }}
                        className="text-[10px] underline hover:text-foreground cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="text-foreground/90 italic">{item.admin_response}</p>
                  </div>
                ) : editingResponseId === item.id ? (
                  <div className="space-y-2 pt-2">
                    <Textarea
                      value={responseText}
                      onChange={(e) => setResponseText(e.target.value)}
                      placeholder="Write an official response from Ghumi Ghumi Team..."
                      rows={2}
                      className="text-xs rounded-xl"
                    />
                    <div className="flex gap-2 justify-end">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingResponseId(null)}
                        className="text-xs h-8 rounded-full"
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleSaveResponse(item.id)}
                        className="text-xs h-8 rounded-full bg-[hsl(150_25%_18%)] text-white"
                      >
                        Save Response
                      </Button>
                    </div>
                  </div>
                ) : null}

                {/* MODERATION ACTION BUTTONS */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-border/50">
                  <div className="flex items-center gap-2">
                    {item.status !== "approved" && (
                      <Button
                        size="sm"
                        onClick={() => moderateFeedback(item.id, { status: "approved" })}
                        className="rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs h-8 px-4 gap-1 cursor-pointer"
                      >
                        <CheckCircle className="h-3.5 w-3.5" /> Approve & Publish
                      </Button>
                    )}
                    {item.status !== "rejected" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => moderateFeedback(item.id, { status: "rejected" })}
                        className="rounded-full border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-50 text-xs h-8 px-4 gap-1 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => moderateFeedback(item.id, { is_featured: !item.is_featured })}
                      className={`rounded-full text-xs h-8 px-3 gap-1 cursor-pointer ${
                        item.is_featured ? "border-[#C8A977] text-[#C8A977] bg-[#C8A977]/10" : ""
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" /> {item.is_featured ? "Featured ★" : "Feature on Home"}
                    </Button>
                  </div>

                  {!item.admin_response && editingResponseId !== item.id && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingResponseId(item.id);
                        setResponseText("");
                      }}
                      className="text-xs h-8 text-muted-foreground hover:text-foreground gap-1 cursor-pointer"
                    >
                      <MessageSquare className="h-3.5 w-3.5" /> Add Official Response
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
