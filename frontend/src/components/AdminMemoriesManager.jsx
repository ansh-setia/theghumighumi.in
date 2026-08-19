import { useEffect, useState, useCallback } from "react";
import { api, formatErr } from "@/lib/api";
import { compressImageFile } from "@/lib/imageUtils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/sonner";
import { Upload, Trash2, Sparkles, Image as ImageIcon, CheckCircle2 } from "lucide-react";

export default function AdminMemoriesManager({ trip }) {
  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [photoBase64, setPhotoBase64] = useState("");
  const [caption, setCaption] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);

  const loadMemories = useCallback(async () => {
    if (!trip?.id) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/trips/${trip.id}/memories`);
      setMemories(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(formatErr(err));
    } finally {
      setLoading(false);
    }
  }, [trip?.id]);

  useEffect(() => {
    loadMemories();
  }, [loadMemories]);

  const onFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const b64 = await compressImageFile(file);
      setPhotoBase64(b64);
    } catch (err) {
      toast.error(err.message || "Failed to process photo");
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!photoBase64) {
      toast.error("Please select an image file to upload.");
      return;
    }

    setUploading(true);
    try {
      await api.post(`/admin/trips/${trip.id}/memories`, {
        trip_id: trip.id,
        image: photoBase64,
        caption: caption.trim(),
        is_featured: isFeatured,
      });

      toast.success("Memory photo uploaded successfully!");
      setPhotoBase64("");
      setCaption("");
      setIsFeatured(false);
      loadMemories();
    } catch (err) {
      toast.error(formatErr(err));
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this photo from trip memories?")) return;
    try {
      await api.delete(`/admin/memories/${id}`);
      toast.success("Photo deleted");
      loadMemories();
    } catch (err) {
      toast.error(formatErr(err));
    }
  };

  const toggleFeatured = async (mem) => {
    try {
      await api.patch(`/admin/memories/${mem.id}`, { is_featured: !mem.is_featured });
      toast.success(mem.is_featured ? "Removed from featured" : "Marked as featured memory");
      loadMemories();
    } catch (err) {
      toast.error(formatErr(err));
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER BANNER */}
      <div className="p-4 rounded-2xl bg-card border border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <Badge className="bg-[hsl(150_25%_18%)] text-white text-xs mb-1">
            Completed Expedition Memories
          </Badge>
          <h3 className="font-display text-xl font-bold text-foreground">
            {trip?.name || "Trip"} Gallery & Memories ({memories.length} Photos)
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Photos uploaded here build social proof and showcase authentic memories on the public trip page.
          </p>
        </div>
      </div>

      {/* UPLOAD FORM */}
      <Card className="bg-card border border-border rounded-2xl shadow-xs">
        <CardContent className="p-5 sm:p-6 space-y-4">
          <span className="label-caps text-muted-foreground flex items-center gap-1.5">
            <Upload className="h-4 w-4 text-emerald-600" /> Upload New Memory Photo
          </span>

          <form onSubmit={handleUpload} className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-4 space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">Select Image File</Label>
              <Input
                type="file"
                accept="image/*"
                onChange={onFileSelect}
                className="rounded-xl border-border text-xs cursor-pointer"
              />
            </div>

            <div className="sm:col-span-5 space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">Photo Caption (Optional)</Label>
              <Input
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="e.g. Summit sunrise at 3,400m with the batch"
                className="rounded-xl border-border text-xs"
              />
            </div>

            <div className="sm:col-span-3 flex items-center gap-2 pb-1">
              <Button
                type="submit"
                disabled={uploading || !photoBase64}
                className="w-full rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] text-white text-xs h-10 font-semibold cursor-pointer"
              >
                {uploading ? "Uploading..." : "Upload Photo →"}
              </Button>
            </div>
          </form>

          {photoBase64 && (
            <div className="pt-2 flex items-center gap-3">
              <img
                src={photoBase64}
                alt="Preview"
                className="h-16 w-24 object-cover rounded-lg border border-border shadow-xs"
              />
              <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1">
                <CheckCircle2 className="h-4 w-4" /> Ready to upload
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* MEMORIES GALLERY GRID */}
      {loading ? (
        <div className="p-10 text-center text-muted-foreground animate-pulse text-sm">
          Loading trip memory photos...
        </div>
      ) : memories.length === 0 ? (
        <Card className="p-12 text-center text-muted-foreground rounded-2xl border-dashed">
          <ImageIcon className="h-10 w-10 mx-auto text-muted-foreground/40 mb-2" />
          No memory photos uploaded for this expedition yet. Upload photos above to publish the trip memory page.
        </Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {memories.map((mem) => (
            <div
              key={mem.id}
              className="group relative rounded-2xl overflow-hidden border border-border bg-card shadow-xs aspect-square flex flex-col justify-between"
            >
              <img
                src={mem.image_url}
                alt={mem.caption || "Trip Memory"}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-90 group-hover:opacity-100 transition-opacity" />

              {/* OVERLAY BADGES */}
              <div className="absolute top-2 left-2 right-2 flex items-center justify-between z-10">
                {mem.is_featured ? (
                  <Badge className="bg-[#C8A977] text-black text-[10px] font-bold">
                    Featured
                  </Badge>
                ) : <span />}
                <button
                  type="button"
                  onClick={() => handleDelete(mem.id)}
                  className="h-7 w-7 rounded-full bg-rose-600/80 hover:bg-rose-600 text-white flex items-center justify-center transition-colors cursor-pointer"
                  title="Delete Photo"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* CAPTION & FEATURE ACTION */}
              <div className="absolute bottom-2 left-2 right-2 z-10 space-y-1 text-white">
                {mem.caption && (
                  <p className="text-xs font-medium line-clamp-2 leading-tight">
                    {mem.caption}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => toggleFeatured(mem)}
                  className="text-[10px] font-semibold text-[#C8A977] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="h-3 w-3" />
                  {mem.is_featured ? "Unfeature" : "Mark Featured"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
