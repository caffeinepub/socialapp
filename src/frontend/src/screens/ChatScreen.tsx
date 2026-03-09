import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Circle, Send } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { UserProfile } from "../backend.d";
import { useApp } from "../context/AppContext";
import { formatDistanceToNow } from "../utils/time";

interface ChatScreenProps {
  profile: UserProfile | null;
}

export function ChatScreen({ profile }: ChatScreenProps) {
  const { chatUsers, activeChatUser, setActiveChatUser } = useApp();

  return (
    <div className="flex flex-col h-full">
      <AnimatePresence mode="wait">
        {activeChatUser ? (
          <ChatThread key={activeChatUser.id} profile={profile} />
        ) : (
          <ChatList
            key="list"
            chatUsers={chatUsers}
            onSelectUser={setActiveChatUser}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Chat list ────────────────────────────────────────────
interface ChatListProps {
  chatUsers: ReturnType<typeof useApp>["chatUsers"];
  onSelectUser: (user: ReturnType<typeof useApp>["chatUsers"][0]) => void;
}

function ChatList({ chatUsers, onSelectUser }: ChatListProps) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="flex flex-col h-full"
    >
      <header className="px-4 py-3 border-b border-border bg-card sticky top-0 z-10">
        <h2 className="font-display text-xl font-black">Messages</h2>
      </header>

      <div className="flex-1 overflow-y-auto scrollbar-hide">
        {chatUsers.length === 0 ? (
          <div
            data-ocid="chat.empty_state"
            className="flex flex-col items-center justify-center py-20 text-center px-6"
          >
            <p className="font-semibold text-lg mb-1">No messages yet</p>
            <p className="text-muted-foreground text-sm">
              Start a conversation with someone you follow.
            </p>
          </div>
        ) : (
          chatUsers.map((user, i) => (
            <button
              key={user.id}
              type="button"
              data-ocid={`chat.item.${i + 1}`}
              onClick={() => onSelectUser(user)}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-secondary/50 transition-colors border-b border-border/30"
            >
              <div className="relative flex-shrink-0">
                <Avatar className="w-12 h-12">
                  <AvatarImage src={user.avatarUrl} />
                  <AvatarFallback className="bg-secondary font-semibold">
                    {user.username.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                {user.isOnline && (
                  <span
                    className="absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-background"
                    style={{ background: "oklch(0.65 0.18 150)" }}
                  />
                )}
              </div>

              <div className="flex-1 min-w-0 text-left">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-sm truncate">
                    {user.username}
                  </p>
                  {user.lastMessageTime && (
                    <span className="text-xs text-muted-foreground flex-shrink-0 ml-1">
                      {formatDistanceToNow(user.lastMessageTime)}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between mt-0.5">
                  <p className="text-sm text-muted-foreground truncate">
                    {user.lastMessage}
                  </p>
                  {user.unreadCount > 0 && (
                    <Badge
                      className="text-white text-xs min-w-[1.2rem] h-5 flex items-center justify-center rounded-full ml-1 flex-shrink-0"
                      style={{ background: "oklch(0.62 0.23 12)" }}
                    >
                      {user.unreadCount}
                    </Badge>
                  )}
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </motion.div>
  );
}

// ── Chat thread ──────────────────────────────────────────
interface ChatThreadProps {
  profile: UserProfile | null;
}

function ChatThread({ profile }: ChatThreadProps) {
  const { activeChatUser, setActiveChatUser, messages, sendMessage } = useApp();
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const user = activeChatUser!;
  const threadMessages = messages[user.id] || [];
  const msgCount = threadMessages.length;

  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll on message count change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgCount]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    sendMessage(user.id, input.trim());
    setInput("");
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="flex flex-col h-full"
    >
      {/* Thread header */}
      <header className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card sticky top-0 z-10">
        <Button
          data-ocid="chat.secondary_button"
          variant="ghost"
          size="icon"
          onClick={() => setActiveChatUser(null)}
          className="rounded-full flex-shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>

        <Avatar className="w-9 h-9">
          <AvatarImage src={user.avatarUrl} />
          <AvatarFallback className="bg-secondary text-sm font-semibold">
            {user.username.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm">{user.username}</p>
          <div className="flex items-center gap-1">
            <Circle
              className="w-2 h-2"
              style={{
                fill: user.isOnline
                  ? "oklch(0.65 0.18 150)"
                  : "oklch(0.55 0 0)",
                color: user.isOnline
                  ? "oklch(0.65 0.18 150)"
                  : "oklch(0.55 0 0)",
              }}
            />
            <span className="text-xs text-muted-foreground">
              {user.isOnline ? "Active now" : "Offline"}
            </span>
          </div>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto scrollbar-hide px-4 py-4 space-y-3">
        {threadMessages.map((msg, i) => {
          const isMe = msg.senderId === "me";
          return (
            <motion.div
              key={msg.id}
              data-ocid={`chat.item.${i + 1}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i < 5 ? i * 0.03 : 0 }}
              className={`flex items-end gap-2 ${isMe ? "flex-row-reverse" : "flex-row"}`}
            >
              {!isMe && (
                <Avatar className="w-7 h-7 flex-shrink-0">
                  <AvatarImage src={user.avatarUrl} />
                  <AvatarFallback className="text-[10px] bg-secondary">
                    {user.username.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              )}
              <div
                className={`max-w-[70%] px-3 py-2 rounded-2xl text-sm ${
                  isMe
                    ? "text-white rounded-br-sm"
                    : "bg-secondary text-secondary-foreground rounded-bl-sm"
                }`}
                style={
                  isMe
                    ? {
                        background:
                          "linear-gradient(135deg, oklch(0.62 0.23 12), oklch(0.58 0.22 320))",
                      }
                    : {}
                }
              >
                {msg.content}
              </div>
            </motion.div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSend}
        className="flex items-center gap-2 px-4 py-3 border-t border-border bg-card safe-bottom"
      >
        <Avatar className="w-8 h-8 flex-shrink-0">
          <AvatarImage src={profile?.avatarUrl} />
          <AvatarFallback className="bg-secondary text-xs font-semibold">
            {profile?.username?.charAt(0).toUpperCase() || "?"}
          </AvatarFallback>
        </Avatar>
        <Input
          data-ocid="chat.input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Message..."
          className="flex-1 rounded-full bg-secondary border-0 focus-visible:ring-1"
        />
        <Button
          type="submit"
          data-ocid="chat.submit_button"
          disabled={!input.trim()}
          size="icon"
          className="rounded-full flex-shrink-0"
          style={
            input.trim()
              ? {
                  background:
                    "linear-gradient(135deg, oklch(0.62 0.23 12), oklch(0.58 0.22 320))",
                  border: "none",
                }
              : {}
          }
        >
          <Send className="w-4 h-4" />
        </Button>
      </form>
    </motion.div>
  );
}
