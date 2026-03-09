import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Heart, MessageCircle, Share2, Volume2, VolumeX } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { UserProfile } from "../backend.d";
import { useApp } from "../context/AppContext";
import { useGetReels } from "../hooks/useQueries";
import type { Post } from "../types/social";

interface ReelCardProps {
  reel: Post;
  index: number;
  currentUsername?: string;
}

function ReelCard({
  reel,
  index,
  currentUsername: _currentUsername,
}: ReelCardProps) {
  const { toggleLike } = useApp();
  const [showHeart, setShowHeart] = useState(false);
  const [muted, setMuted] = useState(true);

  const handleLike = () => {
    toggleLike(reel.id);
    if (!reel.isLiked) {
      setShowHeart(true);
      setTimeout(() => setShowHeart(false), 1000);
    }
  };

  return (
    <div
      data-ocid={`reels.item.${index}`}
      className="snap-start relative w-full h-full bg-black flex items-center justify-center flex-shrink-0"
      style={{ minHeight: "100%" }}
      onDoubleClick={handleLike}
    >
      {/* Video or image content */}
      {reel.isVideo ? (
        <video
          src={reel.imageUrl}
          className="absolute inset-0 w-full h-full object-cover"
          autoPlay
          muted={muted}
          loop
          playsInline
        />
      ) : (
        <img
          src={reel.imageUrl}
          alt={reel.caption}
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}

      {/* Overlay gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />

      {/* Heart animation */}
      <AnimatePresence>
        {showHeart && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1.2, opacity: 1 }}
            exit={{ scale: 1.5, opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
          >
            <Heart className="w-24 h-24 fill-white text-white drop-shadow-lg" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Right action bar */}
      <div className="absolute right-3 bottom-24 flex flex-col items-center gap-6">
        <button
          type="button"
          data-ocid={`reels.item.${index}.toggle`}
          onClick={handleLike}
          className="flex flex-col items-center gap-1"
        >
          <div className="w-10 h-10 rounded-full bg-black/20 flex items-center justify-center">
            <Heart
              className={`w-6 h-6 ${reel.isLiked ? "fill-red-500 text-red-500" : "text-white"}`}
            />
          </div>
          <span className="text-white text-xs font-medium">
            {reel.likeCount.toLocaleString()}
          </span>
        </button>

        <button type="button" className="flex flex-col items-center gap-1">
          <div className="w-10 h-10 rounded-full bg-black/20 flex items-center justify-center">
            <MessageCircle className="w-6 h-6 text-white" />
          </div>
          <span className="text-white text-xs font-medium">
            {reel.comments.length}
          </span>
        </button>

        <button type="button" className="flex flex-col items-center gap-1">
          <div className="w-10 h-10 rounded-full bg-black/20 flex items-center justify-center">
            <Share2 className="w-6 h-6 text-white" />
          </div>
          <span className="text-white text-xs font-medium">Share</span>
        </button>

        {reel.isVideo && (
          <button
            type="button"
            onClick={() => setMuted(!muted)}
            className="w-10 h-10 rounded-full bg-black/20 flex items-center justify-center"
          >
            {muted ? (
              <VolumeX className="w-6 h-6 text-white" />
            ) : (
              <Volume2 className="w-6 h-6 text-white" />
            )}
          </button>
        )}
      </div>

      {/* Bottom info */}
      <div className="absolute left-4 bottom-6 right-16">
        <div className="flex items-center gap-2 mb-2">
          <Avatar className="w-8 h-8 ring-2 ring-white">
            <AvatarImage src={reel.avatarUrl} />
            <AvatarFallback className="bg-secondary text-xs font-bold">
              {reel.username.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <span className="text-white font-semibold text-sm">
            {reel.username}
          </span>
          <Badge
            variant="outline"
            className="text-white border-white text-xs py-0 px-2 h-5"
          >
            Follow
          </Badge>
        </div>
        {reel.caption && (
          <p className="text-white text-sm leading-tight line-clamp-2">
            {reel.caption}
          </p>
        )}
        {reel.tags.length > 0 && (
          <p className="text-white/70 text-xs mt-1">
            {reel.tags.map((t) => `#${t}`).join(" ")}
          </p>
        )}
      </div>
    </div>
  );
}

interface ReelsScreenProps {
  profile: UserProfile | null;
}

export function ReelsScreen({ profile }: ReelsScreenProps) {
  const { reels: localReels } = useApp();
  const { data: backendReels = [], isLoading } = useGetReels();

  // Map backend reels to local Post type
  const mappedBackendReels: Post[] = backendReels.map((r) => ({
    id: r.postId,
    userId: r.author.toString(),
    username: `${r.author.toString().slice(0, 8)}...`,
    avatarUrl: undefined,
    imageUrl: r.url,
    caption: r.caption ?? "",
    tags: r.tags,
    likeCount: 0,
    isLiked: false,
    comments: [],
    createdAt: Number(r.createdAt / BigInt(1_000_000)),
    type: "reel" as const,
    isVideo: r.isVideo,
  }));

  // Merge local optimistic reels (deduped) with backend reels
  const localIds = new Set(localReels.map((r) => r.id));
  const dedupedBackend = mappedBackendReels.filter((r) => !localIds.has(r.id));
  const allReels: Post[] = [...localReels, ...dedupedBackend].sort(
    (a, b) => b.createdAt - a.createdAt,
  );

  if (isLoading) {
    return (
      <div
        className="h-full bg-black flex items-center justify-center"
        data-ocid="reels.loading_state"
      >
        <div className="space-y-4 w-full max-w-sm px-6">
          <Skeleton className="w-full aspect-[9/16] rounded-xl bg-white/10" />
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto snap-mandatory-y scrollbar-hide bg-black">
      {allReels.map((reel, i) => (
        <div
          key={reel.id}
          className="snap-start w-full"
          style={{ height: "100%" }}
        >
          <ReelCard
            reel={reel}
            index={i + 1}
            currentUsername={profile?.username}
          />
        </div>
      ))}

      {allReels.length === 0 && (
        <div
          data-ocid="reels.empty_state"
          className="flex flex-col items-center justify-center h-full text-white text-center px-6"
        >
          <p className="font-semibold text-lg mb-1">No reels yet</p>
          <p className="text-white/60 text-sm">Be the first to post a reel!</p>
        </div>
      )}
    </div>
  );
}
