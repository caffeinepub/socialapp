import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Camera, Loader2, User } from "lucide-react";
import { motion } from "motion/react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useCreateProfile } from "../hooks/useQueries";
import { useStorage } from "../hooks/useStorage";

export function SetupProfileScreen() {
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { mutateAsync: createProfile, isPending } = useCreateProfile();
  const { uploadFile, isUploading, uploadProgress } = useStorage();

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Preview
    const reader = new FileReader();
    reader.onloadend = () => setAvatarPreview(reader.result as string);
    reader.readAsDataURL(file);

    try {
      const { url } = await uploadFile(file);
      setAvatarUrl(url);
      toast.success("Avatar uploaded!");
    } catch {
      toast.error("Failed to upload avatar");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      toast.error("Please enter a username");
      return;
    }
    try {
      await createProfile({
        username: username.trim(),
        bio: bio.trim() || null,
        avatarUrl,
      });
      toast.success("Profile created!");
    } catch {
      toast.error("Failed to create profile. Please try again.");
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-sm mx-auto"
      >
        <div className="text-center mb-8">
          <h2 className="font-display text-3xl font-black mb-2">
            Set up your profile
          </h2>
          <p className="text-muted-foreground text-sm">
            Tell the world who you are
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Avatar */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              <Avatar className="w-24 h-24">
                <AvatarImage src={avatarPreview || undefined} />
                <AvatarFallback className="bg-secondary">
                  <User className="w-10 h-10 text-muted-foreground" />
                </AvatarFallback>
              </Avatar>
              <button
                type="button"
                data-ocid="profile.upload_button"
                onClick={() => fileRef.current?.click()}
                disabled={isUploading}
                className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full flex items-center justify-center shadow-md"
                style={{
                  background:
                    "linear-gradient(135deg, oklch(0.62 0.23 12), oklch(0.58 0.22 320))",
                }}
              >
                {isUploading ? (
                  <Loader2 className="w-4 h-4 text-white animate-spin" />
                ) : (
                  <Camera className="w-4 h-4 text-white" />
                )}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarChange}
              />
            </div>
            {isUploading && (
              <p className="text-xs text-muted-foreground">
                Uploading... {uploadProgress}%
              </p>
            )}
          </div>

          {/* Username */}
          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              data-ocid="profile.input"
              placeholder="your_username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="h-12 rounded-xl"
              required
            />
          </div>

          {/* Bio */}
          <div className="space-y-2">
            <Label htmlFor="bio">
              Bio <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="bio"
              data-ocid="profile.textarea"
              placeholder="Tell people about yourself..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="rounded-xl resize-none"
              rows={3}
            />
          </div>

          <Button
            type="submit"
            data-ocid="profile.submit_button"
            disabled={isPending || !username.trim()}
            className="w-full h-12 text-base font-semibold rounded-xl"
            style={{
              background:
                "linear-gradient(135deg, oklch(0.62 0.23 12), oklch(0.58 0.22 320))",
              border: "none",
            }}
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating profile...
              </>
            ) : (
              "Continue"
            )}
          </Button>
        </form>
      </motion.div>
    </div>
  );
}
