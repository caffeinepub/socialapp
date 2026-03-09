export interface Post {
  id: string;
  userId: string;
  username: string;
  avatarUrl?: string;
  imageUrl: string;
  caption: string;
  tags: string[];
  likeCount: number;
  isLiked: boolean;
  comments: Comment[];
  createdAt: number;
  type: "post" | "reel";
  isVideo?: boolean;
}

export interface Comment {
  id: string;
  userId: string;
  username: string;
  avatarUrl?: string;
  content: string;
  createdAt: number;
}

export interface Story {
  id: string;
  userId: string;
  username: string;
  avatarUrl?: string;
  mediaUrl: string;
  createdAt: number;
  seen: boolean;
}

export interface ChatUser {
  id: string;
  username: string;
  avatarUrl?: string;
  lastMessage?: string;
  lastMessageTime?: number;
  unreadCount: number;
  isOnline: boolean;
}

export interface Message {
  id: string;
  senderId: string;
  content: string;
  timestamp: number;
  type: "text" | "image";
}

export type AppTab = "feed" | "reels" | "upload" | "chat" | "profile";
