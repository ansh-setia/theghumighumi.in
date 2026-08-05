import { useEffect, useState } from "react";
import { api, formatErr, inr } from "@/lib/api";
import { toast } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  Plus, Search, Edit, Trash2, Eye, RefreshCw, Filter, Share2,
  TrendingUp, Users, DollarSign, Award, CheckCircle2, XCircle,
  MessageCircle, BarChart3, PieChart, ArrowUpRight
} from "lucide-react";

const CATEGORIES = [
  "Influencer",
  "Volunteer",
  "Campus Ambassador",
  "Instagram",
  "WhatsApp",
  "Event",
  "College",
  "Other",
];

const categoryColors = {
  Influencer: "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border-purple-200",
  Volunteer: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-200",
  "Campus Ambassador": "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 border-amber-200",
  Instagram: "bg-pink-100 text-pink-800 dark:bg-pink-950 dark:text-pink-300 border-pink-200",
  WhatsApp: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200",
  Event: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border-indigo-200",
  College: "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 border-teal-200",
  Other: "bg-stone-100 text-stone-800 dark:bg-stone-900 dark:text-stone-300 border-stone-200",
};

export default function AdminReferralsManager() {
  const [referrals, setReferrals] = useState([]);
  const [dashData, setDashData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  // Create / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingRef, setEditingRef] = useState(null);
  const [form, setForm] = useState({
    name: "",
    code: "",
    category: "Influencer",
    description: "",
    status: "active",
  });
  const [saving, setSaving] = useState(false);

  // Analytics Drawer / Detail Modal
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  // View Mode: 'table' or 'analytics'
  const [viewTab, setViewTab] = useState("table");

  const loadData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (selectedCategory !== "all") params.append("category", selectedCategory);
      if (selectedStatus !== "all") params.append("status", selectedStatus);

      const [refRes, dashRes] = await Promise.all([
        api.get(`/referrals?${params.toString()}`),
        api.get("/referrals/dashboard").catch(() => ({ data: null })),
      ]);

      setReferrals(Array.isArray(refRes.data) ? refRes.data : []);
      setDashData(dashRes.data || null);
    } catch (err) {
      toast.error(formatErr(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/exhaustive-deps
    loadData();
  }, [search, selectedCategory, selectedStatus]);

  const autoGenerateCode = () => {
    if (!form.name.trim()) {
      toast.error("Please enter a Referral Name first to generate a code");
      return;
    }
    const clean = form.name.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) || "REF";
    const randNum = Math.floor(Math.random() * 90 + 10);
    const genCode = `${clean}${randNum}`;
    setForm(prev => ({ ...prev, code: genCode }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Referral Name is required");
      return;
    }

    try {
      setSaving(true);
      if (editingRef) {
        await api.put(`/referrals/${editingRef.id}`, form);
        toast.success("Referral code updated successfully");
      } else {
        await api.post("/referrals", form);
        toast.success("Referral code generated successfully");
      }
      setFormOpen(false);
      setEditingRef(null);
      setForm({ name: "", code: "", category: "Influencer", description: "", status: "active" });
      loadData();
    } catch (err) {
      toast.error(formatErr(err));
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (refItem) => {
    setEditingRef(refItem);
    setForm({
      name: refItem.name,
      code: refItem.code,
      category: refItem.category || "Influencer",
      description: refItem.description || "",
      status: refItem.status || "active",
    });
    setFormOpen(true);
  };

  const handleToggleStatus = async (refItem) => {
    const nextStatus = refItem.status === "active" ? "disabled" : "active";
    try {
      await api.put(`/referrals/${refItem.id}`, { status: nextStatus });
      toast.success(`Referral code marked as ${nextStatus.toUpperCase()}`);
      loadData();
    } catch (err) {
      toast.error(formatErr(err));
    }
  };

  const handleDelete = async (refItem) => {
    if (!window.confirm(`Delete referral code "${refItem.code}" (${refItem.name})?`)) return;
    try {
      await api.delete(`/referrals/${refItem.id}`);
      toast.success("Referral code deleted");
      loadData();
    } catch (err) {
      toast.error(formatErr(err));
    }
  };

  const handleViewAnalytics = async (refItem) => {
    try {
      setDetailModalOpen(true);
      setLoadingAnalytics(true);
      setAnalyticsData(null);
      const res = await api.get(`/referrals/${refItem.id}/analytics`);
      setAnalyticsData(res.data);
    } catch (err) {
      toast.error(formatErr(err));
    } finally {
      setLoadingAnalytics(false);
    }
  };

  const widgets = dashData?.widgets || {
    total_referral_registrations: 0,
    total_referral_revenue: 0,
    active_referral_codes: 0,
    total_referral_codes: 0,
    top_code: null,
  };

  return (
    <div className="space-y-6" data-testid="admin-referrals-manager">

      {/* TOP HEADER & ACTION BUTTONS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="label-caps text-muted-foreground text-[10px] sm:text-xs">Attribution & Analytics</span>
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Referral Codes Tracking
            <Badge className="bg-[#1E3A29] text-white dark:bg-[#F5C754] dark:text-[#121E16] text-[10px]">
              Attribution Only
            </Badge>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Track which influencers, ambassadors, and campaigns drive student registrations & trip bookings. (No discount logic attached)
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="bg-muted p-1 rounded-full border border-border flex items-center gap-1">
            <button
              onClick={() => setViewTab("table")}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                viewTab === "table"
                  ? "bg-[#1E3A29] text-white dark:bg-[#1E3A29] shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Share2 className="h-3.5 w-3.5" /> Codes List
            </button>
            <button
              onClick={() => setViewTab("analytics")}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                viewTab === "analytics"
                  ? "bg-[#1E3A29] text-white dark:bg-[#1E3A29] shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" /> Marketing Analytics
            </button>
          </div>

          <Button
            onClick={() => {
              setEditingRef(null);
              setForm({ name: "", code: "", category: "Influencer", description: "", status: "active" });
              setFormOpen(true);
            }}
            className="rounded-full bg-[#C9A44B] hover:bg-[#B8933A] text-[#1E2F24] border border-[#D9BF7A] shadow-md font-semibold text-xs h-9 px-4 flex items-center gap-1.5"
            data-testid="generate-referral-code-btn"
          >
            <Plus className="h-4 w-4" /> Generate Referral Code
          </Button>
        </div>
      </div>

      {/* DASHBOARD SUMMARY WIDGETS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card className="bg-card border-border shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Referral Registrations</p>
              <h3 className="text-xl sm:text-2xl font-bold text-foreground mt-1">{widgets.total_referral_registrations}</h3>
              <p className="text-[10px] text-muted-foreground mt-0.5">Attributed Signups</p>
            </div>
            <div className="h-10 w-10 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Referral Revenue</p>
              <h3 className="text-xl sm:text-2xl font-bold text-foreground mt-1">{inr(widgets.total_referral_revenue)}</h3>
              <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5">From Paid Expeditions</p>
            </div>
            <div className="h-10 w-10 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <DollarSign className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Active Codes</p>
              <h3 className="text-xl sm:text-2xl font-bold text-foreground mt-1">
                {widgets.active_referral_codes} <span className="text-xs font-normal text-muted-foreground">/ {widgets.total_referral_codes}</span>
              </h3>
              <p className="text-[10px] text-muted-foreground mt-0.5">Live Tracking Codes</p>
            </div>
            <div className="h-10 w-10 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Award className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Top Performing Code</p>
              <h3 className="text-base sm:text-lg font-bold text-[#C9A44B] mt-1 font-mono truncate max-w-[130px]">
                {widgets.top_code ? widgets.top_code.code : "N/A"}
              </h3>
              <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                {widgets.top_code ? `${widgets.top_code.registrations} reg · ${inr(widgets.top_code.revenue)}` : "No activity yet"}
              </p>
            </div>
            <div className="h-10 w-10 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <TrendingUp className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {viewTab === "table" ? (
        <>
          {/* SEARCH & FILTERS BAR */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card border border-border p-3 rounded-xl shadow-xs">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or referral code..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 h-9 text-xs rounded-full bg-background border-border"
                data-testid="referrals-search-input"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">Category:</span>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="h-9 text-xs rounded-full min-w-[130px] bg-background border-border">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {CATEGORIES.map(cat => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">Status:</span>
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger className="h-9 text-xs rounded-full min-w-[110px] bg-background border-border">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="disabled">Disabled</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {(search || selectedCategory !== "all" || selectedStatus !== "all") && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => { setSearch(""); setSelectedCategory("all"); setSelectedStatus("all"); }}
                  className="h-9 px-2.5 text-xs text-muted-foreground rounded-full hover:text-foreground"
                >
                  Reset
                </Button>
              )}
            </div>
          </div>

          {/* REFERRAL CODES TABLE */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 border-b border-border text-muted-foreground font-medium uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Referral Name</th>
                    <th className="py-3 px-4">Referral Code</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-center">Registrations</th>
                    <th className="py-3 px-4 text-center">Paid Bookings</th>
                    <th className="py-3 px-4 text-right">Revenue Generated</th>
                    <th className="py-3 px-4">Created On</th>
                    <th className="py-3 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60 font-sans-inter">
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-muted-foreground">
                        <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-[#C9A44B]" />
                        Loading referral code records...
                      </td>
                    </tr>
                  ) : referrals.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-muted-foreground">
                        No referral codes found. Click "Generate Referral Code" to create one.
                      </td>
                    </tr>
                  ) : (
                    referrals.map((item) => {
                      const isActive = item.status === "active";
                      const catBadgeClass = categoryColors[item.category] || categoryColors.Other;
                      const dateStr = item.created_at ? new Date(item.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "-";

                      return (
                        <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                          <td className="py-3.5 px-4 font-semibold text-foreground">
                            <div>{item.name}</div>
                            {item.description && (
                              <div className="text-[10px] text-muted-foreground font-normal line-clamp-1">{item.description}</div>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-[#C9A44B]/15 text-[#C9A44B] border border-[#C9A44B]/30 inline-block">
                              {item.code}
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${catBadgeClass}`}>
                              {item.category || "Other"}
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            <button
                              onClick={() => handleToggleStatus(item)}
                              title="Click to toggle status"
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer transition-all ${
                                isActive
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 hover:bg-emerald-200"
                                  : "bg-stone-100 text-stone-600 dark:bg-stone-900 dark:text-stone-400 hover:bg-stone-200"
                              }`}
                            >
                              {isActive ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                              {isActive ? "Active" : "Disabled"}
                            </button>
                          </td>

                          <td className="py-3.5 px-4 text-center font-semibold text-foreground">
                            {item.registrations || 0}
                          </td>

                          <td className="py-3.5 px-4 text-center font-semibold text-foreground">
                            {item.paid_bookings || 0}
                          </td>

                          <td className="py-3.5 px-4 text-right font-bold text-emerald-700 dark:text-emerald-400">
                            {inr(item.revenue_generated || 0)}
                          </td>

                          <td className="py-3.5 px-4 text-muted-foreground text-[11px]">
                            {dateStr}
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleViewAnalytics(item)}
                                title="View detailed analytics & student log"
                                className="h-7 w-7 p-0 rounded-full text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleEdit(item)}
                                title="Edit code details"
                                className="h-7 w-7 p-0 rounded-full text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950"
                              >
                                <Edit className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDelete(item)}
                                title="Delete code"
                                className="h-7 w-7 p-0 rounded-full text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* ANALYTICS CHARTS & CATEGORY PERFORMANCE */
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* TOP 10 CODES BY REVENUE */}
            <Card className="bg-card border-border shadow-xs">
              <CardContent className="p-5">
                <h3 className="font-display text-base font-bold text-foreground mb-4 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[#C9A44B]" /> Top 10 Referral Codes by Revenue
                </h3>
                {dashData?.top_10_codes?.length === 0 ? (
                  <div className="text-xs text-muted-foreground py-8 text-center">No referral performance data recorded yet.</div>
                ) : (
                  <div className="space-y-3">
                    {dashData?.top_10_codes?.map((item, index) => {
                      const maxRev = dashData.top_10_codes[0]?.revenue || 1;
                      const pct = Math.min(100, Math.max(8, (item.revenue / maxRev) * 100));

                      return (
                        <div key={item.code} className="space-y-1">
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span className="flex items-center gap-2 text-foreground">
                              <span className="text-[10px] text-muted-foreground w-4">{index + 1}.</span>
                              <span className="font-mono bg-[#C9A44B]/15 text-[#C9A44B] px-1.5 py-0.5 rounded text-[11px]">
                                {item.code}
                              </span>
                              <span className="text-muted-foreground text-[11px] font-normal truncate max-w-[120px]">
                                ({item.name})
                              </span>
                            </span>
                            <span className="text-emerald-700 dark:text-emerald-400 font-bold">{inr(item.revenue)}</span>
                          </div>
                          <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-[#1E3A29] to-[#C9A44B] rounded-full transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="flex justify-between text-[10px] text-muted-foreground">
                            <span>{item.registrations} Registrations</span>
                            <span>{item.paid_bookings} Paid Bookings</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* CATEGORY PERFORMANCE BREAKDOWN */}
            <Card className="bg-card border-border shadow-xs">
              <CardContent className="p-5">
                <h3 className="font-display text-base font-bold text-foreground mb-4 flex items-center gap-2">
                  <PieChart className="h-4 w-4 text-[#C9A44B]" /> Category Performance Breakdown
                </h3>
                <div className="space-y-3">
                  {dashData?.category_performance?.map((catItem) => {
                    const totalRefRev = widgets.total_referral_revenue || 1;
                    const pct = Math.min(100, Math.max(0, (catItem.revenue / totalRefRev) * 100));
                    const catBadgeClass = categoryColors[catItem.category] || categoryColors.Other;

                    return (
                      <div key={catItem.category} className="border border-border/60 rounded-xl p-3 bg-muted/20 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${catBadgeClass}`}>
                            {catItem.category} ({catItem.code_count} codes)
                          </span>
                          <span className="font-bold text-xs text-foreground">{inr(catItem.revenue)}</span>
                        </div>
                        <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                          <div className="h-full bg-[#1E3A29] rounded-full transition-all" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                          <span>Signups: <strong>{catItem.registrations}</strong></span>
                          <span>Paid Expeditions: <strong>{catItem.paid_bookings}</strong></span>
                          <span>Share: <strong>{pct.toFixed(1)}%</strong></span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

          </div>
        </div>
      )}

      {/* CREATE / EDIT REFERRAL CODE MODAL */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl border-border bg-card">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold text-foreground">
              {editingRef ? "Edit Referral Code" : "Generate Referral Code"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Referral Name <span className="text-rose-500">*</span></Label>
              <Input
                placeholder="e.g. Rohan Sharma / Instagram Campaign"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                className="h-10 text-xs rounded-xl"
                required
                data-testid="referral-name-input"
              />
              <p className="text-[11px] text-muted-foreground">Name of the influencer, volunteer, ambassador, or campaign source.</p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Referral Code <span className="text-rose-500">*</span></Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={autoGenerateCode}
                  className="h-7 text-[11px] rounded-full text-[#C9A44B] border-[#D9BF7A] hover:bg-[#C9A44B]/10 px-2.5"
                  data-testid="auto-generate-code-btn"
                >
                  Auto Generate
                </Button>
              </div>
              <Input
                placeholder="e.g. ROHAN01"
                value={form.code}
                onChange={e => setForm({ ...form, code: e.target.value.toUpperCase().replace(/\s+/g, "").slice(0, 20) })}
                className="h-10 text-xs rounded-xl font-mono uppercase tracking-wider"
                required
                maxLength={20}
                data-testid="referral-code-input"
              />
              <p className="text-[11px] text-muted-foreground">Unique, uppercase code (max 20 characters, no spaces).</p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Category</Label>
              <Select value={form.category} onValueChange={v => setForm({ ...form, category: v })}>
                <SelectTrigger className="h-10 text-xs rounded-xl" data-testid="referral-category-select">
                  <SelectValue placeholder="Select Category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Description (Optional)</Label>
              <Textarea
                placeholder="Internal notes or details about this referral partner/campaign..."
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                className="text-xs rounded-xl min-h-[65px]"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Status</Label>
              <div className="flex items-center gap-4 pt-1">
                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="radio"
                    name="status"
                    checked={form.status === "active"}
                    onChange={() => setForm({ ...form, status: "active" })}
                    className="accent-[#1E3A29]"
                  />
                  <span>Active</span>
                </label>
                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="radio"
                    name="status"
                    checked={form.status === "disabled"}
                    onChange={() => setForm({ ...form, status: "disabled" })}
                    className="accent-stone-600"
                  />
                  <span>Disabled</span>
                </label>
              </div>
            </div>

            <DialogFooter className="pt-3 gap-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)} className="rounded-full text-xs h-9">
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="rounded-full bg-[#1E3A29] hover:bg-[#162D20] text-white text-xs h-9 px-5">
                {saving ? "Saving..." : editingRef ? "Update Code" : "Generate Code"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* REFERRAL DETAILS & ANALYTICS DRAWER MODAL */}
      <Dialog open={detailModalOpen} onOpenChange={setDetailModalOpen}>
        <DialogContent className="sm:max-w-2xl rounded-2xl border-border bg-card max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold text-foreground flex items-center gap-2">
              Referral Analytics & Student Log
            </DialogTitle>
          </DialogHeader>

          {loadingAnalytics || !analyticsData ? (
            <div className="py-12 text-center text-muted-foreground">
              <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-[#C9A44B]" />
              Loading analytics and attributed student records...
            </div>
          ) : (
            <div className="space-y-6 py-2">
              {/* CODE METADATA HEADER CARD */}
              <div className="p-4 rounded-xl bg-muted/40 border border-border flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-bold text-[#C9A44B] bg-[#C9A44B]/15 px-2.5 py-0.5 rounded border border-[#C9A44B]/30">
                      {analyticsData.meta.code}
                    </span>
                    <Badge className="bg-stone-200 text-stone-900 text-[10px]">
                      {analyticsData.meta.category}
                    </Badge>
                    <Badge className={analyticsData.meta.status === "active" ? "bg-emerald-100 text-emerald-800 text-[10px]" : "bg-stone-100 text-stone-600 text-[10px]"}>
                      {analyticsData.meta.status}
                    </Badge>
                  </div>
                  <h3 className="text-base font-bold text-foreground mt-1.5">{analyticsData.meta.name}</h3>
                  {analyticsData.meta.description && (
                    <p className="text-xs text-muted-foreground mt-0.5">{analyticsData.meta.description}</p>
                  )}
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  <div>Created on: {new Date(analyticsData.meta.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</div>
                  <div>Created by: {analyticsData.meta.created_by || "Admin"}</div>
                </div>
              </div>

              {/* STATISTICS GRID */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3 bg-card border border-border rounded-xl text-center">
                  <div className="text-[10px] text-muted-foreground uppercase font-medium">Registrations</div>
                  <div className="text-xl font-bold text-foreground mt-0.5">{analyticsData.statistics.registrations}</div>
                </div>
                <div className="p-3 bg-card border border-border rounded-xl text-center">
                  <div className="text-[10px] text-muted-foreground uppercase font-medium">Paid Bookings</div>
                  <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">{analyticsData.statistics.paid_bookings}</div>
                </div>
                <div className="p-3 bg-card border border-border rounded-xl text-center">
                  <div className="text-[10px] text-muted-foreground uppercase font-medium">Revenue Generated</div>
                  <div className="text-xl font-bold text-[#C9A44B] mt-0.5">{inr(analyticsData.statistics.revenue_generated)}</div>
                </div>
                <div className="p-3 bg-card border border-border rounded-xl text-center">
                  <div className="text-[10px] text-muted-foreground uppercase font-medium">Pending Bookings</div>
                  <div className="text-xl font-bold text-amber-600 mt-0.5">{analyticsData.statistics.pending_bookings}</div>
                </div>
                <div className="p-3 bg-card border border-border rounded-xl text-center">
                  <div className="text-[10px] text-muted-foreground uppercase font-medium">Cancelled Bookings</div>
                  <div className="text-xl font-bold text-rose-600 mt-0.5">{analyticsData.statistics.cancelled_bookings}</div>
                </div>
                <div className="p-3 bg-card border border-border rounded-xl text-center">
                  <div className="text-[10px] text-muted-foreground uppercase font-medium">Conversion Rate</div>
                  <div className="text-xl font-bold text-purple-600 dark:text-purple-400 mt-0.5">{analyticsData.statistics.conversion_rate}%</div>
                </div>
              </div>

              {/* RECENT ATTRIBUTED STUDENTS TABLE */}
              <div>
                <h4 className="font-display text-sm font-bold text-foreground mb-3 flex items-center justify-between">
                  <span>Attributed Students ({analyticsData.recent_students.length})</span>
                  <span className="text-[11px] font-normal text-muted-foreground">Latest signups & bookings</span>
                </h4>

                {analyticsData.recent_students.length === 0 ? (
                  <div className="text-xs text-muted-foreground py-6 text-center border border-border/60 rounded-xl bg-muted/20">
                    No students or bookings attributed to this referral code yet.
                  </div>
                ) : (
                  <div className="border border-border rounded-xl overflow-hidden text-xs">
                    <div className="max-h-64 overflow-y-auto">
                      <table className="w-full text-left">
                        <thead className="bg-muted/60 border-b border-border text-muted-foreground text-[10px] uppercase tracking-wider sticky top-0">
                          <tr>
                            <th className="py-2.5 px-3">Student Name</th>
                            <th className="py-2.5 px-3">Phone</th>
                            <th className="py-2.5 px-3">Trip</th>
                            <th className="py-2.5 px-3">Status</th>
                            <th className="py-2.5 px-3 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                          {analyticsData.recent_students.map((st, idx) => (
                            <tr key={st.booking_id || idx} className="hover:bg-muted/30">
                              <td className="py-2.5 px-3 font-semibold text-foreground">{st.student_name}</td>
                              <td className="py-2.5 px-3 text-muted-foreground">
                                {st.phone ? (
                                  <a
                                    href={`https://wa.me/${st.phone.replace(/[^0-9]/g, "")}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1"
                                  >
                                    <MessageCircle className="h-3 w-3" /> {st.phone}
                                  </a>
                                ) : (
                                  "-"
                                )}
                              </td>
                              <td className="py-2.5 px-3">{st.trip}</td>
                              <td className="py-2.5 px-3">
                                <Badge className={st.booking_status === "paid" ? "bg-emerald-100 text-emerald-800 text-[10px]" : "bg-stone-100 text-stone-700 text-[10px]"}>
                                  {st.booking_status}
                                </Badge>
                              </td>
                              <td className="py-2.5 px-3 text-right font-bold text-foreground">
                                {st.amount ? inr(st.amount) : "-"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailModalOpen(false)} className="rounded-full text-xs h-9">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
