import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Film, ImageIcon, Loader2, Plus, Upload, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import type { UserProfile } from "../backend.d";
import { useApp } from "../context/AppContext";
import { useCreatePost } from "../hooks/useQueries";
import { useStorage } from "../hooks/useStorage";
import type { Post } from "../types/social";

interface UploadScreenProps {
  profile: UserProfile | null;
  userId?: string;
}

export function UploadScreen({ profile, userId: _userId }: UploadScreenProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [postType, setPostType] = useState<"post" | "reel">("post");
  const [isDragging, setIsDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { uploadFile, isUploading, uploadProgress } = useStorage();
  const { mutateAsync: createPost, isPending: isPosting } = useCreatePost();
  const { addPost, setActiveTab } = useApp();

  const handleFileSelect = useCallback((selectedFile: File) => {
    setFile(selectedFile);
    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result as string);
    reader.readAsDataURL(selectedFile);
    // Auto-detect reel from video
    if (selectedFile.type.startsWith("video/")) {
      setPostType("reel");
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) handleFileSelect(f);
  };

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const f = e.dataTransfer.files?.[0];
      if (f) handleFileSelect(f);
    },
    [handleFileSelect],
  );

  const handleAddTag = () => {
    const tag = tagInput.trim().replace(/^#/, "");
    if (tag && !tags.includes(tag)) {
      setTags((prev) => [...prev, tag]);
    }
    setTagInput("");
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast.error("Please select a file to upload");
      return;
    }
    if (!profile) {
      toast.error("Please set up your profile first");
      return;
    }

    try {
      const isVideo = file.type.startsWith("video/");
      const isReel = postType === "reel";

      const { hash, url } = await uploadFile(file);
      await createPost({
        postId: hash,
        caption: caption || null,
        url,
        tags,
        isReel,
        isVideo,
      });

      // Optimistic local update
      const newPost: Post = {
        id: hash,
        userId: "me",
        username: profile.username,
        avatarUrl: profile.avatarUrl,
        imageUrl: url,
        caption,
        tags,
        likeCount: 0,
        isLiked: false,
        comments: [],
        createdAt: Date.now(),
        type: postType,
        isVideo,
      };
      addPost(newPost);

      toast.success(isReel ? "Reel posted!" : "Post shared!");
      // Reset
      setFile(null);
      setPreview(null);
      setCaption("");
      setTags([]);
      setTagInput("");
      setActiveTab(isReel ? "reels" : "feed");
    } catch {
      toast.error("Upload failed. Please try again.");
    }
  };

  const clearFile = () => {
    setFile(null);
    setPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-card sticky top-0 z-10">
        <h2 className="font-display text-xl font-black">New Post</h2>
        {file && (
          <Button
            data-ocid="upload.secondary_button"
            variant="ghost"
            size="sm"
            onClick={clearFile}
          >
            <X className="w-4 h-4 mr-1" />
            Clear
          </Button>
        )}
      </header>

      <div className="flex-1 overflow-y-auto scrollbar-hide p-4 space-y-5">
        {/* Post type tabs */}
        <div className="flex gap-2">
          {(["post", "reel"] as const).map((type) => (
            <button
              key={type}
              type="button"
              data-ocid={`upload.${type}.tab`}
              onClick={() => setPostType(type)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                postType === type
                  ? "text-white shadow-sm"
                  : "bg-secondary text-secondary-foreground"
              }`}
              style={
                postType === type
                  ? {
                      background:
                        "linear-gradient(135deg, oklch(0.62 0.23 12), oklch(0.58 0.22 320))",
                    }
                  : {}
              }
            >
              {type === "post" ? (
                <>
                  <ImageIcon className="w-4 h-4" /> Post
                </>
              ) : (
                <>
                  <Film className="w-4 h-4" /> Reel
                </>
              )}
            </button>
          ))}
        </div>

        {/* Drop zone */}
        <AnimatePresence mode="wait">
          {!file ? (
            <motion.div
              key="dropzone"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              data-ocid="upload.dropzone"
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center gap-4 cursor-pointer transition-all ${
                isDragging
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50 hover:bg-secondary/50"
              }`}
            >
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center"
                style={{
                  background:
                    "linear-gradient(135deg, oklch(0.62 0.23 12 / 0.15), oklch(0.58 0.22 320 / 0.15))",
                }}
              >
                <Upload
                  className="w-7 h-7"
                  style={{ color: "oklch(0.62 0.23 12)" }}
                />
              </div>
              <div className="text-center">
                <p className="font-semibold mb-1">Drop your file here</p>
                <p className="text-sm text-muted-foreground">
                  or tap to browse
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {postType === "reel"
                    ? "Video or image, up to 100MB"
                    : "JPG, PNG, WebP up to 50MB"}
                </p>
              </div>
              <Button
                type="button"
                data-ocid="upload.upload_button"
                variant="outline"
                className="rounded-full"
                onClick={(e) => {
                  e.stopPropagation();
                  fileRef.current?.click();
                }}
              >
                Select {postType === "reel" ? "video" : "photo"}
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="preview"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="relative rounded-2xl overflow-hidden aspect-square bg-black"
            >
              {file.type.startsWith("video/") ? (
                <video
                  src={preview || undefined}
                  className="w-full h-full object-cover"
                  controls
                  muted
                />
              ) : (
                <img
                  src={preview || undefined}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
              )}
              <button
                type="button"
                onClick={clearFile}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 flex items-center justify-center"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <input
          ref={fileRef}
          type="file"
          accept={postType === "reel" ? "image/*,video/*" : "image/*"}
          className="hidden"
          onChange={handleInputChange}
        />

        {/* Caption */}
        <div className="space-y-2">
          <Label htmlFor="caption">Caption</Label>
          <Textarea
            id="caption"
            data-ocid="upload.textarea"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Write a caption..."
            className="rounded-xl resize-none"
            rows={3}
          />
        </div>

        {/* Tags */}
        <div className="space-y-2">
          <Label>Tags</Label>
          <div className="flex gap-2">
            <Input
              data-ocid="upload.input"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleTagKeyDown}
              placeholder="#photography"
              className="rounded-xl flex-1"
            />
            <Button
              type="button"
              data-ocid="upload.secondary_button"
              variant="outline"
              size="icon"
              onClick={handleAddTag}
              className="rounded-xl flex-shrink-0"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="gap-1 rounded-full"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() =>
                      setTags((prev) => prev.filter((t) => t !== tag))
                    }
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>

        {/* Upload progress */}
        {(isUploading || isPosting) && (
          <div
            data-ocid="upload.loading_state"
            className="bg-secondary rounded-xl p-4 flex items-center gap-3"
          >
            <Loader2
              className="w-5 h-5 animate-spin"
              style={{ color: "oklch(0.62 0.23 12)" }}
            />
            <div className="flex-1">
              <p className="text-sm font-medium">
                {isUploading ? `Uploading... ${uploadProgress}%` : "Posting..."}
              </p>
              {isUploading && (
                <div className="mt-1.5 h-1.5 rounded-full bg-border overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${uploadProgress}%`,
                      background:
                        "linear-gradient(90deg, oklch(0.62 0.23 12), oklch(0.58 0.22 320))",
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Submit button */}
        <Button
          data-ocid="upload.submit_button"
          onClick={handleSubmit}
          disabled={!file || isUploading || isPosting}
          className="w-full h-12 text-base font-semibold rounded-xl"
          style={{
            background: file
              ? "linear-gradient(135deg, oklch(0.62 0.23 12), oklch(0.58 0.22 320))"
              : undefined,
            border: "none",
          }}
        >
          {isUploading || isPosting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {isUploading ? "Uploading..." : "Posting..."}
            </>
          ) : (
            `Share ${postType === "reel" ? "Reel" : "Post"}`
          )}
        </Button>
      </div>
    </div>
  );
}
