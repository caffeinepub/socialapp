import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
  Bell,
  Bookmark,
  Camera,
  Grid3X3,
  Heart,
  KeyRound,
  Loader2,
  LogOut,
  Tag,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import type { UserProfile } from "../backend.d";
import { useApp } from "../context/AppContext";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useGetPosts,
  useNotifications,
  useRegisterWithEmail,
  useSaveProfile,
} from "../hooks/useQueries";
import { useStorage } from "../hooks/useStorage";
import { formatDistanceToNow } from "../utils/time";

interface ProfileScreenProps {
  profile: UserProfile | null;
}

type ProfileTab = "posts" | "saved" | "tagged";

// Helper: SHA-256 hash to hex string
async function sha256Hex(text: string): Promise<string> {
  const buffer = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function ProfileScreen({ profile }: ProfileScreenProps) {
  const { posts: localPosts } = useApp();
  const { clear, identity } = useInternetIdentity();
  const [profileTab, setProfileTab] = useState<ProfileTab>("posts");
  const { data: backendPosts = [] } = useGetPosts();

  // Show posts by this user from both local optimistic state and backend
  const myPrincipal = identity?.getPrincipal().toString();
  const ownPosts = [
    ...localPosts.filter(
      (p) => p.userId === "me" || p.username === profile?.username,
    ),
    ...backendPosts
      .filter((p) => p.author.toString() === myPrincipal)
      .map((p) => ({
        id: p.postId,
        userId: p.author.toString(),
        username: profile?.username || p.author.toString().slice(0, 8),
        avatarUrl: profile?.avatarUrl,
        imageUrl: p.url,
        caption: p.caption ?? "",
        tags: p.tags,
        likeCount: 0,
        isLiked: false,
        comments: [],
        createdAt: Number(p.createdAt / BigInt(1_000_000)),
        type: "post" as const,
        isVideo: p.isVideo,
      })),
  ].filter((p, idx, arr) => arr.findIndex((x) => x.id === p.id) === idx);

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-card sticky top-0 z-10">
        <h2 className="font-display text-xl font-black">
          {profile?.username || "Profile"}
        </h2>
        <div className="flex items-center gap-1">
          <NotificationsSheet />
          <Button
            data-ocid="profile.delete_button"
            variant="ghost"
            size="icon"
            onClick={clear}
            className="rounded-full"
            title="Log out"
          >
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto scrollbar-hide">
        {/* Profile info */}
        <div className="px-4 pt-5 pb-4">
          <div className="flex items-start justify-between mb-4">
            <div className="p-[3px] rounded-full story-ring">
              <div className="p-[2px] rounded-full bg-background">
                <Avatar className="w-20 h-20">
                  <AvatarImage src={profile?.avatarUrl} />
                  <AvatarFallback className="text-2xl bg-secondary font-bold">
                    {profile?.username?.charAt(0).toUpperCase() || "?"}
                  </AvatarFallback>
                </Avatar>
              </div>
            </div>

            {/* Stats */}
            <div className="flex gap-5 pt-2">
              {[
                { label: "Posts", value: ownPosts.length },
                { label: "Followers", value: 0 },
                { label: "Following", value: 0 },
              ].map((stat) => (
                <div key={stat.label} className="text-center">
                  <p className="font-bold text-lg leading-none">{stat.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Name & bio */}
          <div className="mb-4">
            {profile?.username && (
              <p className="font-bold">{profile.username}</p>
            )}
            {profile?.bio && (
              <p className="text-sm text-muted-foreground mt-0.5">
                {profile.bio}
              </p>
            )}
          </div>

          {/* Edit profile */}
          <EditProfileSheet profile={profile} />

          {/* Email login setup */}
          <div className="mt-2">
            <EmailLoginSheet />
          </div>
        </div>

        {/* Tabs */}
        <div className="border-t border-border">
          <div className="flex">
            {(["posts", "saved", "tagged"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                data-ocid={`profile.${tab}.tab`}
                onClick={() => setProfileTab(tab)}
                className={`flex-1 flex items-center justify-center py-3 border-b-2 transition-colors ${
                  profileTab === tab
                    ? "border-foreground"
                    : "border-transparent text-muted-foreground"
                }`}
              >
                {tab === "posts" && <Grid3X3 className="w-5 h-5" />}
                {tab === "saved" && <Bookmark className="w-5 h-5" />}
                {tab === "tagged" && <Tag className="w-5 h-5" />}
              </button>
            ))}
          </div>

          {/* Grid of posts */}
          <AnimatePresence mode="wait">
            {profileTab === "posts" && (
              <motion.div
                key="posts"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {ownPosts.length === 0 ? (
                  <div
                    data-ocid="profile.empty_state"
                    className="flex flex-col items-center justify-center py-16 text-center px-6"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-secondary flex items-center justify-center mb-3">
                      <Grid3X3 className="w-7 h-7 text-muted-foreground" />
                    </div>
                    <p className="font-semibold mb-1">No posts yet</p>
                    <p className="text-sm text-muted-foreground">
                      Share photos and videos.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-0.5">
                    {ownPosts.map((post, i) => (
                      <div
                        key={post.id}
                        data-ocid={`profile.item.${i + 1}`}
                        className="aspect-square overflow-hidden bg-muted relative"
                      >
                        {post.isVideo ? (
                          <video
                            src={post.imageUrl}
                            className="w-full h-full object-cover"
                            muted
                            playsInline
                          />
                        ) : (
                          <img
                            src={post.imageUrl}
                            alt={post.caption}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {profileTab === "saved" && (
              <motion.div
                key="saved"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                data-ocid="profile.saved.empty_state"
                className="flex flex-col items-center justify-center py-16 text-center px-6"
              >
                <Bookmark className="w-10 h-10 text-muted-foreground mb-3" />
                <p className="font-semibold mb-1">No saved posts</p>
                <p className="text-sm text-muted-foreground">
                  Save posts to see them here.
                </p>
              </motion.div>
            )}

            {profileTab === "tagged" && (
              <motion.div
                key="tagged"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                data-ocid="profile.tagged.empty_state"
                className="flex flex-col items-center justify-center py-16 text-center px-6"
              >
                <Tag className="w-10 h-10 text-muted-foreground mb-3" />
                <p className="font-semibold mb-1">No tagged posts</p>
                <p className="text-sm text-muted-foreground">
                  Posts you're tagged in appear here.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <footer className="py-6 text-center border-t border-border">
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted-foreground inline-flex items-center gap-1 hover:text-foreground transition-colors"
          >
            © {new Date().getFullYear()}. Built with{" "}
            <Heart
              className="w-3 h-3 fill-current"
              style={{ color: "oklch(0.62 0.23 12)" }}
            />{" "}
            using caffeine.ai
          </a>
        </footer>
      </div>
    </div>
  );
}

// ── Email Login Sheet ────────────────────────────────────
function EmailLoginSheet() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const { mutateAsync: registerWithEmail, isPending } = useRegisterWithEmail();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError("Please enter your email");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    try {
      const passwordHash = await sha256Hex(password);
      const result = await registerWithEmail({
        email: email.trim(),
        passwordHash,
      });
      if (result === null) {
        setSuccess(true);
        toast.success("Email login set up successfully!");
      } else {
        setError(result);
      }
    } catch {
      setError("Failed to set up email login. Please try again.");
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) {
          setError(null);
          setSuccess(false);
        }
      }}
    >
      <SheetTrigger asChild>
        <Button
          data-ocid="profile.email_login.open_modal_button"
          variant="outline"
          className="w-full rounded-xl font-semibold"
        >
          <KeyRound className="w-4 h-4 mr-2" />
          Set up email login
        </Button>
      </SheetTrigger>
      <SheetContent
        data-ocid="profile.email_login.sheet"
        side="bottom"
        className="rounded-t-2xl px-6 pb-10 max-h-[90vh] overflow-y-auto"
      >
        <SheetHeader className="mb-6">
          <SheetTitle className="font-display text-xl font-black">
            Email Login
          </SheetTitle>
        </SheetHeader>

        {success ? (
          <div
            data-ocid="profile.email_login.success_state"
            className="text-center py-8 space-y-3"
          >
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center mx-auto"
              style={{
                background:
                  "linear-gradient(135deg, oklch(0.62 0.23 12), oklch(0.58 0.22 320))",
              }}
            >
              <KeyRound className="w-6 h-6 text-white" />
            </div>
            <p className="font-semibold text-lg">Email login enabled!</p>
            <p className="text-sm text-muted-foreground">
              Your email is now linked to your account as an additional login
              credential.
            </p>
            <Button
              data-ocid="profile.email_login.close_button"
              variant="outline"
              className="w-full rounded-xl mt-4"
              onClick={() => setOpen(false)}
            >
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Link an email and password to your account as an additional
              credential.
            </p>
            <Separator />

            <div className="space-y-2">
              <Label htmlFor="email-login">Email</Label>
              <Input
                id="email-login"
                data-ocid="profile.email_login.input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-xl"
                autoComplete="email"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email-password">Password</Label>
              <Input
                id="email-password"
                data-ocid="profile.email_login.input"
                type="password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="rounded-xl"
                autoComplete="new-password"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email-confirm-password">Confirm Password</Label>
              <Input
                id="email-confirm-password"
                data-ocid="profile.email_login.confirm.input"
                type="password"
                placeholder="Repeat your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="rounded-xl"
                autoComplete="new-password"
                required
              />
            </div>

            {error && (
              <p
                data-ocid="profile.email_login.error_state"
                className="text-sm text-destructive"
              >
                {error}
              </p>
            )}

            <Button
              type="submit"
              data-ocid="profile.email_login.submit_button"
              disabled={isPending}
              className="w-full h-12 rounded-xl font-semibold"
              style={{
                background:
                  "linear-gradient(135deg, oklch(0.62 0.23 12), oklch(0.58 0.22 320))",
                border: "none",
              }}
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Setting up...
                </>
              ) : (
                "Enable Email Login"
              )}
            </Button>
            <Button
              type="button"
              data-ocid="profile.email_login.cancel_button"
              variant="ghost"
              className="w-full rounded-xl"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
}

// ── Edit Profile Sheet ───────────────────────────────────
function EditProfileSheet({ profile }: { profile: UserProfile | null }) {
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState(profile?.username || "");
  const [bio, setBio] = useState(profile?.bio || "");
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatarUrl || "");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { mutateAsync: saveProfile, isPending } = useSaveProfile();
  const { uploadFile, isUploading } = useStorage();

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setAvatarPreview(reader.result as string);
    reader.readAsDataURL(file);
    try {
      const { url } = await uploadFile(file);
      setAvatarUrl(url);
      toast.success("Avatar updated!");
    } catch {
      toast.error("Failed to upload avatar");
    }
  };

  const handleSave = async () => {
    try {
      await saveProfile({
        username: username.trim(),
        bio: bio.trim() || undefined,
        avatarUrl: avatarUrl || undefined,
      });
      toast.success("Profile saved!");
      setOpen(false);
    } catch {
      toast.error("Failed to save profile");
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          data-ocid="profile.edit_button"
          variant="outline"
          className="w-full rounded-xl font-semibold"
        >
          Edit Profile
        </Button>
      </SheetTrigger>
      <SheetContent
        data-ocid="profile.sheet"
        side="bottom"
        className="rounded-t-2xl px-6 pb-10 max-h-[90vh] overflow-y-auto"
      >
        <SheetHeader className="mb-6">
          <SheetTitle className="font-display text-xl font-black">
            Edit Profile
          </SheetTitle>
        </SheetHeader>

        <div className="space-y-5">
          {/* Avatar */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              <Avatar className="w-20 h-20">
                <AvatarImage src={avatarPreview || avatarUrl || undefined} />
                <AvatarFallback className="bg-secondary text-xl font-bold">
                  {username?.charAt(0).toUpperCase() || "?"}
                </AvatarFallback>
              </Avatar>
              <button
                type="button"
                data-ocid="profile.upload_button"
                onClick={() => fileRef.current?.click()}
                disabled={isUploading}
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center shadow-md"
                style={{
                  background:
                    "linear-gradient(135deg, oklch(0.62 0.23 12), oklch(0.58 0.22 320))",
                }}
              >
                {isUploading ? (
                  <Loader2 className="w-3.5 h-3.5 text-white animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5 text-white" />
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
          </div>

          <div className="space-y-2">
            <Label>Username</Label>
            <Input
              data-ocid="profile.edit.input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="rounded-xl"
            />
          </div>

          <div className="space-y-2">
            <Label>Bio</Label>
            <Textarea
              data-ocid="profile.edit.textarea"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="rounded-xl resize-none"
              rows={3}
              placeholder="Tell people about yourself..."
            />
          </div>

          <Button
            data-ocid="profile.save_button"
            onClick={handleSave}
            disabled={isPending || !username.trim()}
            className="w-full h-12 rounded-xl font-semibold"
            style={{
              background:
                "linear-gradient(135deg, oklch(0.62 0.23 12), oklch(0.58 0.22 320))",
              border: "none",
            }}
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
          <Button
            data-ocid="profile.cancel_button"
            variant="ghost"
            className="w-full rounded-xl"
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ── Notifications Sheet ──────────────────────────────────
function NotificationsSheet() {
  const [open, setOpen] = useState(false);
  const { data: notifications = [], isLoading } = useNotifications();

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          data-ocid="profile.open_modal_button"
          variant="ghost"
          size="icon"
          className="rounded-full relative"
        >
          <Bell className="w-5 h-5" />
          {notifications.filter((n) => !n.isRead).length > 0 && (
            <span
              className="absolute top-1 right-1 w-2 h-2 rounded-full"
              style={{ background: "oklch(0.62 0.23 12)" }}
            />
          )}
        </Button>
      </SheetTrigger>
      <SheetContent
        data-ocid="profile.dialog"
        side="bottom"
        className="rounded-t-2xl px-6 pb-10 max-h-[80vh]"
      >
        <SheetHeader className="mb-4">
          <div className="flex items-center justify-between">
            <SheetTitle className="font-display text-xl font-black">
              Notifications
            </SheetTitle>
            <button
              type="button"
              data-ocid="profile.close_button"
              onClick={() => setOpen(false)}
              className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </SheetHeader>

        <div className="overflow-y-auto scrollbar-hide space-y-1">
          {isLoading ? (
            <div
              data-ocid="profile.loading_state"
              className="text-center py-8 text-muted-foreground"
            >
              <Loader2 className="w-6 h-6 animate-spin mx-auto" />
            </div>
          ) : notifications.length === 0 ? (
            <div data-ocid="profile.empty_state" className="text-center py-12">
              <Bell className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="font-semibold">No notifications yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                When someone likes or comments on your posts, you'll see it
                here.
              </p>
            </div>
          ) : (
            notifications.map((notif, i) => (
              <NotificationItem
                key={notif.notificationId}
                notif={notif}
                index={i + 1}
              />
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function NotificationItem({
  notif,
  index,
}: { notif: import("../backend.d").Notification; index: number }) {
  const getIcon = () => {
    switch (notif.notificationType.__kind__) {
      case "like":
        return "❤️";
      case "comment":
        return "💬";
      case "follow":
        return "👤";
    }
  };

  const getText = () => {
    switch (notif.notificationType.__kind__) {
      case "like":
        return "liked your post";
      case "comment":
        return `commented: "${notif.notificationType.comment}"`;
      case "follow":
        return "started following you";
    }
  };

  return (
    <div
      data-ocid={`profile.notification.item.${index}`}
      className={`flex items-center gap-3 px-3 py-3 rounded-xl ${!notif.isRead ? "bg-secondary/70" : ""}`}
    >
      <span className="text-xl">{getIcon()}</span>
      <div className="flex-1">
        <p className="text-sm">
          <span className="font-semibold">
            {notif.user.toString().slice(0, 8)}...
          </span>{" "}
          {getText()}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {formatDistanceToNow(Number(notif.timestamp / BigInt(1_000_000)))}
        </p>
      </div>
      {!notif.isRead && (
        <div
          className="w-2 h-2 rounded-full flex-shrink-0"
          style={{ background: "oklch(0.62 0.23 12)" }}
        />
      )}
    </div>
  );
}
