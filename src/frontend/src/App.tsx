import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import { AnimatePresence, motion } from "motion/react";
import { BottomNav } from "./components/BottomNav";
import { AppProvider, useApp } from "./context/AppContext";
import { useInternetIdentity } from "./hooks/useInternetIdentity";
import { useCallerProfile } from "./hooks/useQueries";
import { AuthScreen } from "./screens/AuthScreen";
import { ChatScreen } from "./screens/ChatScreen";
import { FeedScreen } from "./screens/FeedScreen";
import { ProfileScreen } from "./screens/ProfileScreen";
import { ReelsScreen } from "./screens/ReelsScreen";
import { SetupProfileScreen } from "./screens/SetupProfileScreen";
import { UploadScreen } from "./screens/UploadScreen";

function AppShell() {
  const { identity, isInitializing } = useInternetIdentity();
  const { data: profile, isLoading: isProfileLoading } = useCallerProfile();
  const { activeTab } = useApp();

  // Loading
  if (isInitializing || (identity && isProfileLoading)) {
    return <LoadingSkeleton />;
  }

  // Not authenticated
  if (!identity) {
    return <AuthScreen />;
  }

  // Authenticated but no profile
  if (identity && !isProfileLoading && !profile) {
    return <SetupProfileScreen />;
  }

  const userId = identity.getPrincipal().toString();

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* Mobile container */}
      <div className="flex-1 flex flex-col max-w-[430px] mx-auto w-full relative bg-card shadow-xl min-h-screen">
        {/* Screen content */}
        <div
          className={`flex-1 overflow-hidden ${activeTab === "reels" ? "bg-black" : ""}`}
          style={{ height: "calc(100vh - 56px)" }}
        >
          <AnimatePresence mode="wait">
            {activeTab === "feed" && (
              <ScreenWrapper key="feed">
                <FeedScreen profile={profile ?? null} userId={userId} />
              </ScreenWrapper>
            )}
            {activeTab === "reels" && (
              <ScreenWrapper key="reels">
                <ReelsScreen profile={profile ?? null} />
              </ScreenWrapper>
            )}
            {activeTab === "upload" && (
              <ScreenWrapper key="upload">
                <UploadScreen profile={profile ?? null} userId={userId} />
              </ScreenWrapper>
            )}
            {activeTab === "chat" && (
              <ScreenWrapper key="chat">
                <ChatScreen profile={profile ?? null} />
              </ScreenWrapper>
            )}
            {activeTab === "profile" && (
              <ScreenWrapper key="profile">
                <ProfileScreen profile={profile ?? null} />
              </ScreenWrapper>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom navigation */}
        <div className="sticky bottom-0 z-20">
          <BottomNav />
        </div>
      </div>

      <Toaster position="top-center" />
    </div>
  );
}

function ScreenWrapper({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="h-full overflow-hidden"
    >
      {children}
    </motion.div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center">
      <div className="w-full max-w-[430px] mx-auto p-4 space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-32 rounded-lg" />
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
        <div className="flex gap-3 overflow-hidden">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="flex flex-col items-center gap-1 flex-shrink-0"
            >
              <Skeleton className="w-16 h-16 rounded-full" />
              <Skeleton className="w-12 h-3 rounded" />
            </div>
          ))}
        </div>
        {[1, 2].map((i) => (
          <div key={i} className="space-y-3">
            <div className="flex items-center gap-2">
              <Skeleton className="w-9 h-9 rounded-full" />
              <Skeleton className="w-32 h-4 rounded" />
            </div>
            <Skeleton className="w-full aspect-square rounded-none" />
            <div className="space-y-2">
              <Skeleton className="w-24 h-4 rounded" />
              <Skeleton className="w-48 h-3 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
