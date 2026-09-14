import React, { useEffect, useState, useCallback } from "react";
import { api, inr } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Compass, TrendingUp, Users, DollarSign, Layers } from "lucide-react";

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
    total_activity_revenue: 0,
    total_combined_revenue: 0,
    total_single_bookings: 0,
    total_single_revenue: 0,
    total_combo_bookings: 0,
    total_combo_revenue: 0,
    activity_attachment_rate: 0,
  };

  const activities = reportData?.activities || [];

  return (
    <div className="space-y-5">
      {/* HEADER & FILTER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card border border-border/80 p-4 rounded-2xl shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-primary" />
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              Optional Activities & Combo Analytics
            </h2>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Track activity uptake, standalone vs combo headcounts, and extra add-on revenue separate from base trip sales.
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
                Activity Revenue
              </span>
              <DollarSign className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-foreground font-mono">
              {inr(summary.total_activity_revenue)}
            </div>
            <div className="text-[11px] text-muted-foreground flex items-center gap-1">
              <span>Base Trip: {inr(summary.total_base_revenue)}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-xs bg-card/60">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Combo Bookings
              </span>
              <Sparkles className="h-4 w-4 text-amber-500" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-foreground font-mono">
              {summary.total_combo_bookings} <span className="text-xs font-normal text-muted-foreground">orders</span>
            </div>
            <div className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
              {inr(summary.total_combo_revenue)} combo revenue
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-xs bg-card/60">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Single Add-ons
              </span>
              <Layers className="h-4 w-4 text-primary" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-foreground font-mono">
              {summary.total_single_bookings} <span className="text-xs font-normal text-muted-foreground">orders</span>
            </div>
            <div className="text-[11px] text-muted-foreground">
              {inr(summary.total_single_revenue)} single revenue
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
                <th className="p-3 font-semibold text-center">Standalone</th>
                <th className="p-3 font-semibold text-center">In Combos</th>
                <th className="p-3 font-semibold text-center">Total Headcount</th>
                <th className="p-3 font-semibold text-right">Generated Revenue</th>
              </tr>
            </thead>
            <tbody>
              {activities.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-xs text-muted-foreground">
                    No activities configured or booked for the selected filter.
                  </td>
                </tr>
              ) : (
                activities.map((act) => {
                  const hasCapacity = act.capacity && Number(act.capacity) > 0;
                  const capPct = hasCapacity ? Math.min(100, Math.round((act.total_count / act.capacity) * 100)) : null;

                  return (
                    <tr key={act.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                      <td className="p-3 font-bold text-foreground">
                        <div>{act.name}</div>
                        {hasCapacity && (
                          <div className="text-[10px] text-muted-foreground font-normal mt-0.5">
                            Capacity: {act.total_count}/{act.capacity} ({capPct}% filled)
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-muted-foreground text-xs">{act.trip_name || "—"}</td>
                      <td className="p-3 text-right font-mono font-medium">{inr(act.price)}</td>
                      <td className="p-3 text-center font-mono">{act.standalone_count}</td>
                      <td className="p-3 text-center font-mono text-amber-600 dark:text-amber-400 font-semibold">
                        {act.combo_count}
                      </td>
                      <td className="p-3 text-center font-mono font-bold text-foreground">
                        <Badge variant="secondary" className="font-mono text-xs">
                          {act.total_count} pax
                        </Badge>
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {inr(act.total_revenue)}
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
