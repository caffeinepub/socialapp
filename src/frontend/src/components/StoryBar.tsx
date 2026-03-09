import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, Plus } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useApp } from "../context/AppContext";
import { useCreateStory, useGetStories } from "../hooks/useQueries";
import { useStorage } from "../hooks/useStorage";
import type { Story } from "../types/social";

interface StoryBarProps {
  currentUsername?: string;
  currentAvatarUrl?: string;
}

export function StoryBar({ currentUsername, currentAvatarUrl }: StoryBarProps) {
  const { stories: localStories, markStorySeen, addStory } = useApp();
  const { data: backendStories = [] } = useGetStories();
  const { uploadFile, isUploading } = useStorage();
  const { mutateAsync: createStory, isPending: isCreatingStory } =
    useCreateStory();
  const storyFileRef = useRef<HTMLInputElement>(null);
  const [isUploadingStory, setIsUploadingStory] = useState(false);

  // Map backend stories to local type
  const mappedBackendStories: Story[] = backendStories.map((s) => ({
    id: s.storyId,
    userId: s.author.toString(),
    username: `${s.author.toString().slice(0, 8)}...`,
    avatarUrl: undefined,
    mediaUrl: s.mediaUrl,
    createdAt: Number(s.createdAt / BigInt(1_000_000)),
    seen: false,
  }));

  // Merge local optimistic stories with backend stories (deduplicated)
  const localIds = new Set(localStories.map((s) => s.id));
  const dedupedBackend = mappedBackendStories.filter(
    (s) => !localIds.has(s.id),
  );
  const allStories: Story[] = [...localStories, ...dedupedBackend].sort(
    (a, b) => b.createdAt - a.createdAt,
  );

  const handleStoryFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (storyFileRef.current) storyFileRef.current.value = "";

    setIsUploadingStory(true);
    try {
      const isVideo = file.type.startsWith("video/");
      const { hash, url } = await uploadFile(file);
      await createStory({ storyId: hash, mediaUrl: url, isVideo });

      // Optimistic local add
      const newStory: Story = {
        id: hash,
        userId: "me",
        username: currentUsername || "me",
        avatarUrl: currentAvatarUrl,
        mediaUrl: url,
        createdAt: Date.now(),
        seen: false,
      };
      addStory(newStory);

      toast.success("Story posted!");
    } catch {
      toast.error("Failed to upload story. Please try again.");
    } finally {
      setIsUploadingStory(false);
    }
  };

  const isLoading = isUploading || isCreatingStory || isUploadingStory;

  return (
    <div className="flex gap-4 px-4 py-3 overflow-x-auto scrollbar-hide border-b border-border">
      {/* My story — clickable to upload */}
      <div className="flex flex-col items-center gap-1 flex-shrink-0">
        <button
          type="button"
          data-ocid="story.upload_button"
          onClick={() => !isLoading && storyFileRef.current?.click()}
          disabled={isLoading}
          className="relative focus:outline-none"
          aria-label="Add your story"
        >
          <Avatar className="w-16 h-16 ring-2 ring-border">
            <AvatarImage src={currentAvatarUrl} />
            <AvatarFallback className="bg-secondary text-secondary-foreground font-semibold">
              {currentUsername?.charAt(0).toUpperCase() || "?"}
            </AvatarFallback>
          </Avatar>
          <div
            className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center ring-2 ring-background"
            style={{
              background:
                "linear-gradient(135deg, oklch(0.62 0.23 12), oklch(0.58 0.22 320))",
            }}
          >
            {isLoading ? (
              <Loader2 className="w-3 h-3 text-white animate-spin" />
            ) : (
              <Plus className="w-3 h-3 text-white" strokeWidth={3} />
            )}
          </div>
        </button>
        <span className="text-xs text-muted-foreground truncate w-16 text-center">
          {isLoading ? "Uploading..." : "Your story"}
        </span>
      </div>

      {/* Hidden file input for story upload */}
      <input
        ref={storyFileRef}
        type="file"
        accept="image/*,video/*"
        className="hidden"
        onChange={handleStoryFileChange}
      />

      {/* Other stories */}
      {allStories.map((story) => (
        <button
          key={story.id}
          type="button"
          onClick={() => markStorySeen(story.id)}
          className="flex flex-col items-center gap-1 flex-shrink-0 focus:outline-none"
          aria-label={`${story.username}'s story`}
        >
          <div
            className={`p-[2px] rounded-full ${story.seen ? "bg-border" : "story-ring"}`}
          >
            <div className="p-[2px] rounded-full bg-background">
              <Avatar className="w-14 h-14">
                <AvatarImage src={story.avatarUrl} />
                <AvatarFallback className="bg-secondary text-secondary-foreground font-semibold text-sm">
                  {story.username.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </div>
          </div>
          <span className="text-xs text-foreground truncate w-16 text-center">
            {story.username}
          </span>
        </button>
      ))}
    </div>
  );
}
