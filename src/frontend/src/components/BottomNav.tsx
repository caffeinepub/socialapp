import { Home, MessageCircle, Play, PlusSquare, User } from "lucide-react";
import { motion } from "motion/react";
import { useApp } from "../context/AppContext";
import type { AppTab } from "../types/social";

const TABS: { id: AppTab; icon: React.ReactNode; label: string }[] = [
  { id: "feed", icon: <Home className="w-6 h-6" />, label: "Home" },
  { id: "reels", icon: <Play className="w-6 h-6" />, label: "Reels" },
  { id: "upload", icon: <PlusSquare className="w-7 h-7" />, label: "Post" },
  {
    id: "chat",
    icon: <MessageCircle className="w-6 h-6" />,
    label: "Messages",
  },
  { id: "profile", icon: <User className="w-6 h-6" />, label: "Profile" },
];

export function BottomNav() {
  const { activeTab, setActiveTab } = useApp();

  return (
    <nav className="flex items-center bg-card border-t border-border safe-bottom">
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        const isUpload = tab.id === "upload";

        return (
          <button
            key={tab.id}
            type="button"
            data-ocid={`nav.${tab.id}.link`}
            onClick={() => setActiveTab(tab.id)}
            aria-label={tab.label}
            className="flex-1 flex flex-col items-center justify-center py-2 gap-0.5 relative"
          >
            {isUpload ? (
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{
                  background:
                    "linear-gradient(135deg, oklch(0.62 0.23 12), oklch(0.58 0.22 320))",
                }}
              >
                <div className="text-white">{tab.icon}</div>
              </div>
            ) : (
              <motion.div
                animate={{ scale: isActive ? 1 : 1 }}
                whileTap={{ scale: 0.85 }}
                className={`transition-colors ${
                  isActive ? "" : "text-muted-foreground"
                }`}
                style={isActive ? { color: "oklch(0.62 0.23 12)" } : {}}
              >
                {tab.icon}
              </motion.div>
            )}
            {!isUpload && (
              <span
                className={`text-[10px] font-medium transition-colors ${
                  isActive ? "" : "text-muted-foreground"
                }`}
                style={isActive ? { color: "oklch(0.62 0.23 12)" } : {}}
              >
                {tab.label}
              </span>
            )}
            {isActive && !isUpload && (
              <motion.div
                layoutId="nav-indicator"
                className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full"
                style={{ background: "oklch(0.62 0.23 12)" }}
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}
