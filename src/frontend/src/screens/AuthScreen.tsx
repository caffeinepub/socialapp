import { Button } from "@/components/ui/button";
import { Camera, Loader2 } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";

export function AuthScreen() {
  const { login, isLoggingIn, isLoginError, loginError } =
    useInternetIdentity();
  const [clicked, setClicked] = useState(false);

  const handleLogin = () => {
    setClicked(true);
    login();
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-6 py-12">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute top-[-10%] right-[-10%] w-80 h-80 rounded-full opacity-10"
          style={{ background: "oklch(0.58 0.22 12)" }}
        />
        <div
          className="absolute bottom-[-5%] left-[-5%] w-60 h-60 rounded-full opacity-8"
          style={{ background: "oklch(0.58 0.22 320)" }}
        />
      </div>

      <div className="relative w-full max-w-sm mx-auto flex flex-col items-center gap-8">
        {/* Logo */}
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, type: "spring", bounce: 0.4 }}
          className="flex flex-col items-center gap-4"
        >
          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center shadow-lg"
            style={{
              background:
                "linear-gradient(135deg, oklch(0.62 0.23 12), oklch(0.58 0.22 320))",
            }}
          >
            <Camera className="w-10 h-10 text-white" strokeWidth={1.5} />
          </div>
          <h1 className="font-display text-4xl font-black tracking-tight gradient-text">
            Lumina
          </h1>
          <p className="text-muted-foreground text-sm text-center leading-relaxed">
            Share moments. Connect with the world.
          </p>
        </motion.div>

        {/* Feature highlights */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="w-full space-y-3"
        >
          {[
            { emoji: "📸", text: "Share photos & videos", delay: 0.3 },
            { emoji: "🎬", text: "Watch & create reels", delay: 0.4 },
            { emoji: "💬", text: "Private direct messages", delay: 0.5 },
          ].map((item) => (
            <motion.div
              key={item.emoji}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: item.delay }}
              className="flex items-center gap-3 px-4 py-3 rounded-xl bg-secondary"
            >
              <span className="text-xl">{item.emoji}</span>
              <span className="text-sm font-medium text-secondary-foreground">
                {item.text}
              </span>
            </motion.div>
          ))}
        </motion.div>

        {/* Login button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.4 }}
          className="w-full"
        >
          <Button
            data-ocid="auth.primary_button"
            onClick={handleLogin}
            disabled={isLoggingIn || clicked}
            className="w-full h-12 text-base font-semibold rounded-xl"
            style={{
              background:
                "linear-gradient(135deg, oklch(0.62 0.23 12), oklch(0.58 0.22 320))",
              border: "none",
            }}
          >
            {isLoggingIn || clicked ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Connecting...
              </>
            ) : (
              "Sign in to get started"
            )}
          </Button>

          {isLoginError && (
            <p
              data-ocid="auth.error_state"
              className="mt-3 text-sm text-destructive text-center"
            >
              {loginError?.message || "Login failed. Please try again."}
            </p>
          )}

          <p className="mt-4 text-xs text-muted-foreground text-center">
            Secured by Internet Identity — no passwords needed
          </p>
        </motion.div>
      </div>
    </div>
  );
}
