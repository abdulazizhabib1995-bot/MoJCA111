import { useState } from "react";
import { Link } from "react-router-dom";
import logo from "@/assets/logo.jpg";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import ImageDropzone from "@/components/ImageDropzone";
import ImageResult from "@/components/ImageResult";

const Index = () => {
  const { user } = useAuth();
  const [isUploading, setIsUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [directUrl, setDirectUrl] = useState<string | null>(null);
  const [imageId, setImageId] = useState<string | null>(null);
  const [imageStatus, setImageStatus] = useState<"active" | "paused">("active");

  const handleUpload = async (file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File too large. Max size is 10MB.");
      return;
    }

    setIsUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const fileName = `${crypto.randomUUID()}.${ext}`;

      const { error } = await supabase.storage
        .from("images")
        .upload(fileName, file, { contentType: file.type });

      if (error) throw error;

      const { data: urlData } = supabase.storage
        .from("images")
        .getPublicUrl(fileName);

      const storageUrl = urlData.publicUrl;

      // Save record to database
      const { data: imageRecord, error: dbError } = await supabase
        .from("uploaded_images")
        .insert({
          file_name: fileName,
          original_name: file.name,
          storage_url: storageUrl,
          status: "active",
          user_id: user?.id,
        })
        .select()
        .single();

      if (dbError) throw dbError;

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const shareableUrl = `${supabaseUrl}/functions/v1/serve-image?id=${imageRecord.id}`;

      setImageId(imageRecord.id);
      setImageUrl(shareableUrl);
      setDirectUrl(storageUrl);
      setImageStatus("active");
      toast.success("Sawirka si guul leh ayaa loo soo geliyay!");
    } catch (err: any) {
      console.error(err);
      toast.error("Upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!imageId) return;
    const newStatus = imageStatus === "active" ? "paused" : "active";
    
    const { error } = await supabase
      .from("uploaded_images")
      .update({ status: newStatus })
      .eq("id", imageId);

    if (error) {
      toast.error("Status update failed.");
      return;
    }

    setImageStatus(newStatus);
    toast.success(newStatus === "active" ? "Linkiga waa la hawlgeliyay!" : "Linkiga waa la joojiyay!");
  };

  const handleReset = () => {
    setImageUrl(null);
    setDirectUrl(null);
    setImageId(null);
    setImageStatus("active");
  };

  return (
    <div className="min-h-screen gradient-surface">
      <div className="w-full max-w-xl mx-auto px-4 py-12 sm:py-20">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full overflow-hidden mb-5">
            <img src={logo} alt="Wasaaradda Cadaaladda & Arrimaha Dastuurka" className="w-full h-full object-cover" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-foreground tracking-tight leading-tight">
            Wasaaradda Cadaaladda & Arrimaha Dastuurka
          </h1>
          <p className="text-muted-foreground mt-2 text-base">
            Soo geli sawir, hel link aad la wadaagi karto.
          </p>
        </div>

        {/* Main content */}
        {imageUrl ? (
          <ImageResult
            imageUrl={imageUrl}
            directUrl={directUrl!}
            status={imageStatus}
            onToggleStatus={handleToggleStatus}
            onReset={handleReset}
          />
        ) : (
          <ImageDropzone
            onFileSelected={handleUpload}
            isUploading={isUploading}
          />
        )}

        {/* Footer */}
        <div className="text-center mt-12 space-y-2">
          <div className="flex justify-center gap-4">
            <Link to="/manage" className="text-sm font-display font-semibold text-primary hover:underline">
              📋 Maaree linkiyaadii hore
            </Link>
            <Link to="/id-card" className="text-sm font-display font-semibold text-primary hover:underline">
              🪪 ID Card
            </Link>
          </div>
          <p className="text-xs text-muted-foreground">
            No login required • Images are publicly accessible
          </p>
        </div>
      </div>
    </div>
  );
};

export default Index;
