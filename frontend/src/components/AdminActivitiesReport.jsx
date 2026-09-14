import React, { useEffect, useState, useCallback } from "react";
import { api, inr } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Compass, TrendingUp, Users, DollarSign, Layers, Tag, Percent } from "lucide-react";

export default function AdminActivitiesReport({ trips = [] }) {
  const [selectedTripId, setSelectedTripId] = useState("all");
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const q = selectedTripId !== "all" ? `?trip_id=${selectedTripId}` : "";
      const res = await api.get(`/admin/activities-report${q}`);
      setReportData(res.data);
    } catch (err) {
      console.error("Failed to load activities report", err);
    } finally {
      setLoading(false);
    }
  }, [selectedTripId]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const summary = reportData?.summary || {
    total_bookings: 0,
    total_base_revenue: 0,
    total_activity_subtotal: 0,
    total_discount_awarded: 0,
    total_activity_revenue: 0,
    total_combined_revenue: 0,
    total_activity_bookings: 0,
    activity_attachment_rate: 0,
  };

  const tierBreakdown = reportData?.tier_breakdown || [];
  const activities = reportData?.activities || [];

  return (
    <div className="space-y-5">
      {/* HEADER & FILTER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card border border-border/80 p-4 rounded-2xl shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-primary" />
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              Optional Activities & Discount Tiers Analytics
            </h2>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Analyze activity headcounts, flat-rupee discounts awarded, and tier adoption driving basket sizes.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Select value={selectedTripId} onValueChange={setSelectedTripId}>
            <SelectTrigger className="w-full sm:w-56 h-9 text-xs rounded-xl bg-background" data-testid="activity-trip-filter">
              <SelectValue placeholder="Filter by Expedition" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Expeditions</SelectItem>
              {trips.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="border-border/70 shadow-xs bg-card/60">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Net Activity Revenue
              </span>
              <DollarSign className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-foreground font-mono">
              {inr(summary.total_activity_revenue)}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Gross Subtotal: {inr(summary.total_activity_subtotal)}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-xs bg-card/60">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Total Discounts Given
              </span>
              <Tag className="h-4 w-4 text-amber-500" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-amber-600 dark:text-amber-400 font-mono">
              {inr(summary.total_discount_awarded)}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Flat ₹ savings across orders
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-xs bg-card/60">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Activity Bookings
              </span>
              <Layers className="h-4 w-4 text-primary" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-foreground font-mono">
              {summary.total_activity_bookings} <span className="text-xs font-normal text-muted-foreground">/ {summary.total_bookings}</span>
            </div>
            <div className="text-[11px] text-muted-foreground">
              Orders with ≥ 1 activity
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-xs bg-card/60">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Attachment Rate
              </span>
              <TrendingUp className="h-4 w-4 text-sky-500" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-foreground font-mono">
              {summary.activity_attachment_rate}%
            </div>
            <div className="text-[11px] text-muted-foreground">
              of travelers add activities
            </div>
          </CardContent>
        </Card>
      </div>

      {/* DISCOUNT TIER ADOPTION BREAKDOWN */}
      <div className="bg-card border border-border rounded-xl p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-500" />
            <span className="text-xs sm:text-sm font-bold text-foreground">
              Discount Tier Adoption & Basket Distribution
            </span>
          </div>
          <span className="text-xs text-muted-foreground">
            {summary.total_bookings} total bookings
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {tierBreakdown.map((t, idx) => {
            const pct = summary.total_bookings > 0 ? Math.round((t.count / summary.total_bookings) * 100) : 0;
            return (
              <div key={idx} className="p-3 rounded-lg bg-background/80 border border-border/80 space-y-1.5">
                <div className="text-xs font-semibold text-foreground truncate" title={t.label}>
                  {t.label}
                </div>
                <div className="flex items-baseline justify-between">
                  <div className="text-lg font-bold font-mono text-foreground">
                    {t.count} <span className="text-xs font-normal text-muted-foreground">({pct}%)</span>
                  </div>
                  {t.total_discount > 0 && (
                    <Badge variant="outline" className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono">
                      -{inr(t.total_discount)}
                    </Badge>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ACTIVITIES BREAKDOWN TABLE */}
      <div className="bg-card border border-border rounded-xl overflow-hidden shadow-xs">
        <div className="p-4 border-b border-border/80 flex items-center justify-between">
          <span className="text-xs sm:text-sm font-bold text-foreground">
            Activity-Wise Headcount & Revenue Breakdown
          </span>
          <Badge variant="outline" className="text-xs">
            {activities.length} Configured Activities
          </Badge>
        </div>

        <div className="overflow-x-auto scrollbar-none">
          <table className="w-full text-xs sm:text-sm min-w-[700px]">
            <thead>
              <tr className="border-b border-border text-left bg-muted/60 text-muted-foreground">
                <th className="p-3 font-semibold">Activity Name</th>
                <th className="p-3 font-semibold">Expedition</th>
                <th className="p-3 font-semibold text-right">Unit Price</th>
                <th className="p-3 font-semibold text-center">Headcount (Pax)</th>
                <th className="p-3 font-semibold text-right">Gross Subtotal</th>
                <th className="p-3 font-semibold text-right">Net Revenue</th>
              </tr>
            </thead>
            <tbody>
              {activities.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-xs text-muted-foreground">
                    No activities configured or booked for the selected filter.
                  </td>
                </tr>
              ) : (
                activities.map((act) => {
                  const hasCapacity = act.capacity && Number(act.capacity) > 0;
                  const capPct = hasCapacity ? Math.min(100, Math.round((act.headcount / act.capacity) * 100)) : null;

                  return (
                    <tr key={act.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                      <td className="p-3 font-bold text-foreground">
                        <div>{act.name}</div>
                        {hasCapacity && (
                          <div className="text-[10px] text-muted-foreground font-normal mt-0.5">
                            Capacity: {act.headcount}/{act.capacity} ({capPct}% filled)
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-muted-foreground text-xs">{act.trip_name || "—"}</td>
                      <td className="p-3 text-right font-mono font-medium">{inr(act.price)}</td>
                      <td className="p-3 text-center font-mono font-bold text-foreground">
                        <Badge variant="secondary" className="font-mono text-xs">
                          {act.headcount} pax
                        </Badge>
                      </td>
                      <td className="p-3 text-right font-mono text-muted-foreground">
                        {inr(act.gross_revenue)}
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {inr(act.net_revenue)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
