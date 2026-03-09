import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useState,
} from "react";
import type { AppTab, ChatUser, Message, Post, Story } from "../types/social";

// ── Seed chat data (kept for DM demo) ────────────────────
const SEED_CHAT_USERS: ChatUser[] = [
  {
    id: "u2",
    username: "maya_travels",
    avatarUrl: "https://i.pravatar.cc/150?img=47",
    lastMessage: "That view is incredible!",
    lastMessageTime: Date.now() - 900000,
    unreadCount: 2,
    isOnline: true,
  },
  {
    id: "u3",
    username: "leo_photo",
    avatarUrl: "https://i.pravatar.cc/150?img=12",
    lastMessage: "Thanks for the feedback 🙏",
    lastMessageTime: Date.now() - 3600000,
    unreadCount: 0,
    isOnline: false,
  },
  {
    id: "u4",
    username: "sofia_art",
    avatarUrl: "https://i.pravatar.cc/150?img=32",
    lastMessage: "See you at the gallery opening!",
    lastMessageTime: Date.now() - 86400000,
    unreadCount: 1,
    isOnline: true,
  },
  {
    id: "u5",
    username: "chef_carlos",
    avatarUrl: "https://i.pravatar.cc/150?img=59",
    lastMessage: "I'll send you the recipe",
    lastMessageTime: Date.now() - 172800000,
    unreadCount: 0,
    isOnline: false,
  },
];

const SEED_MESSAGES: Record<string, Message[]> = {
  u2: [
    {
      id: "m1",
      senderId: "u2",
      content: "Hey! Loved your latest post 😍",
      timestamp: Date.now() - 7200000,
      type: "text",
    },
    {
      id: "m2",
      senderId: "me",
      content: "Thank you! It was an amazing hike",
      timestamp: Date.now() - 7100000,
      type: "text",
    },
    {
      id: "m3",
      senderId: "u2",
      content: "That view is incredible!",
      timestamp: Date.now() - 900000,
      type: "text",
    },
  ],
  u3: [
    {
      id: "m4",
      senderId: "me",
      content: "Your golden hour shots are stunning!",
      timestamp: Date.now() - 7200000,
      type: "text",
    },
    {
      id: "m5",
      senderId: "u3",
      content: "Thanks for the feedback 🙏",
      timestamp: Date.now() - 3600000,
      type: "text",
    },
  ],
  u4: [
    {
      id: "m6",
      senderId: "u4",
      content: "Are you coming to the gallery opening Friday?",
      timestamp: Date.now() - 90000000,
      type: "text",
    },
    {
      id: "m7",
      senderId: "me",
      content: "Wouldn't miss it!",
      timestamp: Date.now() - 89000000,
      type: "text",
    },
    {
      id: "m8",
      senderId: "u4",
      content: "See you at the gallery opening!",
      timestamp: Date.now() - 86400000,
      type: "text",
    },
  ],
  u5: [
    {
      id: "m9",
      senderId: "me",
      content: "That pasta recipe looked amazing",
      timestamp: Date.now() - 180000000,
      type: "text",
    },
    {
      id: "m10",
      senderId: "u5",
      content: "I'll send you the recipe",
      timestamp: Date.now() - 172800000,
      type: "text",
    },
  ],
};

// ── Context ──────────────────────────────────────────────
interface AppContextValue {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  posts: Post[];
  reels: Post[];
  stories: Story[];
  chatUsers: ChatUser[];
  messages: Record<string, Message[]>;
  addPost: (post: Post) => void;
  addStory: (story: Story) => void;
  toggleLike: (postId: string) => void;
  addComment: (
    postId: string,
    comment: {
      content: string;
      username: string;
      userId: string;
      avatarUrl?: string;
    },
  ) => void;
  markStorySeen: (storyId: string) => void;
  sendMessage: (userId: string, content: string) => void;
  activeChatUser: ChatUser | null;
  setActiveChatUser: (user: ChatUser | null) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [activeTab, setActiveTab] = useState<AppTab>("feed");
  // Posts/reels/stories are now fetched from the backend via useGetPosts, useGetReels, useGetStories.
  // These local arrays serve only as optimistic overlays for items added in this session.
  const [posts, setPosts] = useState<Post[]>([]);
  const [reels, setReels] = useState<Post[]>([]);
  const [stories, setStories] = useState<Story[]>([]);
  const [chatUsers, setChatUsers] = useState<ChatUser[]>(SEED_CHAT_USERS);
  const [messages, setMessages] =
    useState<Record<string, Message[]>>(SEED_MESSAGES);
  const [activeChatUser, setActiveChatUser] = useState<ChatUser | null>(null);

  const addPost = useCallback((post: Post) => {
    if (post.type === "reel") {
      setReels((prev) => [post, ...prev]);
    } else {
      setPosts((prev) => [post, ...prev]);
    }
  }, []);

  const addStory = useCallback((story: Story) => {
    setStories((prev) => [story, ...prev]);
  }, []);

  const toggleLike = useCallback((postId: string) => {
    const updater = (prev: Post[]) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              isLiked: !p.isLiked,
              likeCount: p.isLiked ? p.likeCount - 1 : p.likeCount + 1,
            }
          : p,
      );
    setPosts(updater);
    setReels(updater);
  }, []);

  const addComment = useCallback(
    (
      postId: string,
      comment: {
        content: string;
        username: string;
        userId: string;
        avatarUrl?: string;
      },
    ) => {
      const newComment = {
        id: `c${Date.now()}`,
        ...comment,
        createdAt: Date.now(),
      };
      const updater = (prev: Post[]) =>
        prev.map((p) =>
          p.id === postId ? { ...p, comments: [...p.comments, newComment] } : p,
        );
      setPosts(updater);
      setReels(updater);
    },
    [],
  );

  const markStorySeen = useCallback((storyId: string) => {
    setStories((prev) =>
      prev.map((s) => (s.id === storyId ? { ...s, seen: true } : s)),
    );
  }, []);

  const sendMessage = useCallback((userId: string, content: string) => {
    const msg: Message = {
      id: `m${Date.now()}`,
      senderId: "me",
      content,
      timestamp: Date.now(),
      type: "text",
    };
    setMessages((prev) => ({
      ...prev,
      [userId]: [...(prev[userId] || []), msg],
    }));
    setChatUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {
              ...u,
              lastMessage: content,
              lastMessageTime: Date.now(),
              unreadCount: 0,
            }
          : u,
      ),
    );
  }, []);

  return (
    <AppContext.Provider
      value={{
        activeTab,
        setActiveTab,
        posts,
        reels,
        stories,
        chatUsers,
        messages,
        addPost,
        addStory,
        toggleLike,
        addComment,
        markStorySeen,
        sendMessage,
        activeChatUser,
        setActiveChatUser,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
