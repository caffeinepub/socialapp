import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Bookmark,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Send,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useApp } from "../context/AppContext";
import { useCommentOnPost, useLikePost } from "../hooks/useQueries";
import type { Post } from "../types/social";
import { formatDistanceToNow } from "../utils/time";

interface PostCardProps {
  post: Post;
  index: number;
  currentUsername?: string;
  currentAvatarUrl?: string;
  currentUserId?: string;
}

export function PostCard({
  post,
  index,
  currentUsername,
  currentAvatarUrl,
  currentUserId,
}: PostCardProps) {
  const { toggleLike, addComment } = useApp();
  const { mutate: likePost } = useLikePost();
  const { mutate: commentOnPost } = useCommentOnPost();
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [showHeart, setShowHeart] = useState(false);

  const handleLike = () => {
    toggleLike(post.id);
    likePost(post.id);
    if (!post.isLiked) {
      setShowHeart(true);
      setTimeout(() => setShowHeart(false), 1000);
    }
  };

  const handleDoubleTap = () => {
    if (!post.isLiked) {
      handleLike();
    } else {
      setShowHeart(true);
      setTimeout(() => setShowHeart(false), 1000);
    }
  };

  const handleComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !currentUsername) return;
    addComment(post.id, {
      content: commentText.trim(),
      username: currentUsername,
      userId: currentUserId || "me",
      avatarUrl: currentAvatarUrl,
    });
    commentOnPost({ postId: post.id, content: commentText.trim() });
    setCommentText("");
  };

  return (
    <motion.article
      data-ocid={`feed.item.${index}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
      className="bg-card border-b border-border"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="p-[2px] rounded-full story-ring">
            <div className="p-[2px] rounded-full bg-background">
              <Avatar className="w-8 h-8">
                <AvatarImage src={post.avatarUrl} />
                <AvatarFallback className="bg-secondary text-secondary-foreground text-xs font-bold">
                  {post.username.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold">{post.username}</p>
            <p className="text-xs text-muted-foreground">
              {formatDistanceToNow(post.createdAt)}
            </p>
          </div>
        </div>
        <Button variant="ghost" size="icon" className="w-8 h-8">
          <MoreHorizontal className="w-5 h-5" />
        </Button>
      </div>

      {/* Image / Video */}
      <div
        className="relative aspect-square overflow-hidden bg-muted"
        onDoubleClick={handleDoubleTap}
      >
        {post.isVideo ? (
          <video
            src={post.imageUrl}
            className="w-full h-full object-cover"
            controls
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
      </div>

      {/* Actions */}
      <div className="px-4 pt-3 pb-1">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-4">
            <button
              type="button"
              data-ocid={`feed.item.${index}.toggle`}
              onClick={handleLike}
              className="transition-transform active:scale-90"
              aria-label={post.isLiked ? "Unlike" : "Like"}
            >
              <motion.div whileTap={{ scale: 0.8 }}>
                <Heart
                  className={`w-6 h-6 transition-colors ${post.isLiked ? "fill-red-500 text-red-500" : "text-foreground"}`}
                />
              </motion.div>
            </button>
            <button
              type="button"
              onClick={() => setShowComments(!showComments)}
              aria-label="Comments"
            >
              <MessageCircle className="w-6 h-6" />
            </button>
            <button type="button" aria-label="Share">
              <Send className="w-6 h-6" />
            </button>
          </div>
          <button type="button" aria-label="Save">
            <Bookmark className="w-6 h-6" />
          </button>
        </div>

        {/* Like count */}
        <p className="text-sm font-semibold mb-1">
          {post.likeCount.toLocaleString()} likes
        </p>

        {/* Caption */}
        {post.caption && (
          <p className="text-sm">
            <span className="font-semibold mr-1">{post.username}</span>
            {post.caption}
          </p>
        )}

        {/* Tags */}
        {post.tags.length > 0 && (
          <p className="text-sm mt-1" style={{ color: "oklch(0.52 0.18 260)" }}>
            {post.tags.map((t) => `#${t}`).join(" ")}
          </p>
        )}

        {/* Comment toggle */}
        {post.comments.length > 0 && (
          <button
            type="button"
            onClick={() => setShowComments(!showComments)}
            className="text-xs text-muted-foreground mt-1"
          >
            View all {post.comments.length} comments
          </button>
        )}
      </div>

      {/* Comments section */}
      <AnimatePresence>
        {showComments && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-2 space-y-2 max-h-48 overflow-y-auto">
              {post.comments.map((comment) => (
                <div key={comment.id} className="flex items-start gap-2">
                  <Avatar className="w-6 h-6 flex-shrink-0">
                    <AvatarImage src={comment.avatarUrl} />
                    <AvatarFallback className="text-[10px] bg-secondary">
                      {comment.username.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <p className="text-xs">
                    <span className="font-semibold mr-1">
                      {comment.username}
                    </span>
                    {comment.content}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add comment */}
      <form
        onSubmit={handleComment}
        className="flex items-center gap-2 px-4 pb-3 pt-1 border-t border-border/50"
      >
        <Avatar className="w-7 h-7 flex-shrink-0">
          <AvatarImage src={currentAvatarUrl} />
          <AvatarFallback className="bg-secondary text-xs">
            {currentUsername?.charAt(0).toUpperCase() || "?"}
          </AvatarFallback>
        </Avatar>
        <Input
          data-ocid={`feed.item.${index}.input`}
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder="Add a comment..."
          className="h-8 text-xs rounded-full border-0 bg-muted flex-1 focus-visible:ring-0"
        />
        {commentText.trim() && (
          <button
            type="submit"
            className="text-xs font-semibold"
            style={{ color: "oklch(0.62 0.23 12)" }}
          >
            Post
          </button>
        )}
      </form>
    </motion.article>
  );
}
