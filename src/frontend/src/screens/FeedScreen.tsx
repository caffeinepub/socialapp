import { Skeleton } from "@/components/ui/skeleton";
import { Camera } from "lucide-react";
import type { UserProfile } from "../backend.d";
import { PostCard } from "../components/PostCard";
import { StoryBar } from "../components/StoryBar";
import { useApp } from "../context/AppContext";
import { useGetPosts } from "../hooks/useQueries";
import type { Post } from "../types/social";

interface FeedScreenProps {
  profile: UserProfile | null;
  userId?: string;
}

export function FeedScreen({ profile, userId }: FeedScreenProps) {
  const { posts: localPosts } = useApp();
  const { data: backendPosts = [], isLoading } = useGetPosts();

  // Map backend posts to the local Post type
  const mappedBackendPosts: Post[] = backendPosts.map((p) => ({
    id: p.postId,
    userId: p.author.toString(),
    username: `${p.author.toString().slice(0, 8)}...`,
    avatarUrl: undefined,
    imageUrl: p.url,
    caption: p.caption ?? "",
    tags: p.tags,
    likeCount: 0,
    isLiked: false,
    comments: [],
    createdAt: Number(p.createdAt / BigInt(1_000_000)),
    type: "post" as const,
    isVideo: p.isVideo,
  }));

  // Merge: local optimistic posts first (deduped by id), then backend posts
  const localIds = new Set(
    localPosts.filter((p) => p.type === "post").map((p) => p.id),
  );
  const dedupedBackend = mappedBackendPosts.filter((p) => !localIds.has(p.id));
  const allPosts: Post[] = [
    ...localPosts.filter((p) => p.type === "post"),
    ...dedupedBackend,
  ].sort((a, b) => b.createdAt - a.createdAt);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-card sticky top-0 z-10">
        <h1 className="font-display text-2xl font-black gradient-text">
          Lumina
        </h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Camera"
            className="p-2 rounded-full hover:bg-secondary transition-colors"
          >
            <Camera className="w-6 h-6" />
          </button>
        </div>
      </header>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto scrollbar-hide">
        <StoryBar
          currentUsername={profile?.username}
          currentAvatarUrl={profile?.avatarUrl}
        />

        {isLoading ? (
          <div className="space-y-6 p-4" data-ocid="feed.loading_state">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-3">
                <div className="flex items-center gap-2">
                  <Skeleton className="w-9 h-9 rounded-full" />
                  <Skeleton className="w-32 h-4 rounded" />
                </div>
                <Skeleton className="w-full aspect-square rounded-none" />
                <div className="space-y-2 px-1">
                  <Skeleton className="w-24 h-4 rounded" />
                  <Skeleton className="w-48 h-3 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : allPosts.length === 0 ? (
          <div
            data-ocid="feed.empty_state"
            className="flex flex-col items-center justify-center py-20 text-center px-6"
          >
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 bg-secondary">
              <Camera className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="font-semibold text-lg mb-1">No posts yet</p>
            <p className="text-muted-foreground text-sm">
              Follow people or share your first post!
            </p>
          </div>
        ) : (
          allPosts.map((post, i) => (
            <PostCard
              key={post.id}
              post={post}
              index={i + 1}
              currentUsername={profile?.username}
              currentAvatarUrl={profile?.avatarUrl}
              currentUserId={userId}
            />
          ))
        )}
      </div>
    </div>
  );
}
