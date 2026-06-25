"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { Sparkles, AlertCircle, Check, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

const COLLAGE_POSTERS = [
  {
    title: "Stranger Things",
    poster: "https://m.media-amazon.com/images/M/MV5BNjRiMTA4NWUtNmE0ZC00NGM0LWJhMDUtZWIzMDM5ZDIzNTg3XkEyXkFqcGc@._V1_QL75_UY562_CR35,0,380,562_.jpg",
    sticker: "🍿 BINGEING",
    stickerColor: "bg-[#F15BB5] text-white",
    rotate: -4,
  },
  {
    title: "Dune: Part Two",
    poster: "https://m.media-amazon.com/images/M/MV5BNTc0YmQxMjEtODI5MC00NjFiLTlkMWUtOGQ5NjFmYWUyZGJhXkEyXkFqcGc@._V1_QL75_UX380_CR0,0,380,562_.jpg",
    sticker: "🔥 MASTERPIECE",
    stickerColor: "bg-[#00BBF9] text-white",
    rotate: 3,
  },
  {
    title: "Spider-Man",
    poster: "https://m.media-amazon.com/images/M/MV5BNThiZjA3MjItZGY5Ni00ZmJhLWEwN2EtOTBlYTA4Y2E0M2ZmXkEyXkFqcGc@._V1_SX300.jpg",
    sticker: "🕷️ SPIDER-VERSE",
    stickerColor: "bg-[#9B5DE5] text-white",
    rotate: -3,
  },
  {
    title: "Demon Slayer",
    poster: "https://m.media-amazon.com/images/M/MV5BMTI3OTMyMjQ2OV5BMl5BanBnXkFtZTcwOTY3ODI0MQ@@._V1_SX300.jpg",
    sticker: "🎌 SHONEN GOAT",
    stickerColor: "bg-[#FEE440] text-gray-950",
    rotate: 5,
  },
];

function LoginContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  // Display authentication errors from redirect URL
  useEffect(() => {
    const errorParam = searchParams.get("error");
    if (errorParam) {
      setMessage({ text: errorParam, isError: true });
    }
  }, [searchParams]);

  // Check if user is already logged in
  useEffect(() => {
    const checkUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        router.push("/dashboard");
      }
    };
    checkUser();
  }, [router, supabase]);

  const handleGoogleLogin = async () => {
    setMessage(null);
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setMessage({ text: error.message, isError: true });
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b071e] text-white flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden font-body selection:bg-[#F15BB5] selection:text-white">
      {/* Decorative backdrop glow elements */}
      <div className="absolute top-1/4 left-0 w-[500px] h-[500px] bg-[#9B5DE5]/10 rounded-full blur-[140px] -z-10" />
      <div className="absolute bottom-10 right-0 w-[400px] h-[400px] bg-[#00BBF9]/10 rounded-full blur-[120px] -z-10" />

      <div className="max-w-7xl mx-auto w-full grid lg:grid-cols-12 gap-12 items-center z-10">
        
        {/* Left Column (Redesigned Login Card) */}
        <div className="lg:col-span-5 flex flex-col justify-center">
          <div className="text-center lg:text-left space-y-4 mb-8">
            <Link href="/" className="inline-flex items-center gap-2 group justify-center lg:justify-start">
              <span className="font-storyline text-4xl sm:text-5xl font-normal text-white group-hover:text-[#00F5D4] transition-colors duration-200">
                Bingelyyy
              </span>
            </Link>
            <h2 className="text-3xl font-black text-white font-heading tracking-tight">
              Welcome back
            </h2>
            <p className="text-sm text-gray-400 font-semibold font-heading max-w-sm mx-auto lg:mx-0">
              Collaborative watchlists for movies and TV shows. Vote, comment, and decide what to watch next.
            </p>
          </div>

          <div className="bg-[#2A1B5D]/40 backdrop-blur-sm py-8 px-4 border border-white/10 sm:rounded-[32px] sm:px-10 space-y-6 shadow-2xl">
            {message && (
              <div
                className={`p-4 border rounded-xl text-sm font-semibold flex items-center gap-2 backdrop-blur-sm ${
                  message.isError
                    ? "bg-red-500/10 border-red-500/20 text-red-400"
                    : "bg-green-500/10 border-green-500/20 text-green-400"
                }`}
              >
                {message.isError ? (
                  <AlertCircle className="w-5 h-5 shrink-0" />
                ) : (
                  <Check className="w-5 h-5 shrink-0 animate-bounce" />
                )}
                <span>{message.text}</span>
              </div>
            )}

            {/* Google Login CTA */}
            <div className="space-y-4">
              <button
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full flex justify-center items-center gap-3 py-4 px-4 border border-white/10 rounded-card bg-white hover:bg-gray-50 text-gray-950 font-black text-sm hover:scale-102 hover:shadow-[0_0_25px_rgba(255,255,255,0.15)] transition-all duration-300 disabled:opacity-50 select-none cursor-pointer"
              >
                {/* Google Icon SVG */}
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12 5.04c1.62 0 3.08.56 4.22 1.65l3.15-3.15C17.45 1.74 14.96 1 12 1 7.35 1 3.39 3.65 1.5 7.5l3.77 2.92C6.16 7.42 8.87 5.04 12 5.04z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.82-.07-1.61-.21-2.38H12v4.51h6.44c-.28 1.48-1.12 2.73-2.38 3.58l3.7 2.87c2.16-1.99 3.73-4.92 3.73-8.58z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.58c-.24-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29L1.5 7.08C.54 9.06 0 11.27 0 13.62s.54 4.56 1.5 6.54l3.77-2.92c-.24-.72-.38-1.49-.38-2.29z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c3.24 0 5.97-1.08 7.96-2.91l-3.7-2.87c-1.03.69-2.34 1.1-4.26 1.1-3.13 0-5.84-2.38-6.73-5.38L1.5 15.86c1.89 3.85 5.85 6.5 10.5 6.5z"
                  />
                </svg>
                <span>{loading ? "Connecting..." : "Continue with Google"}</span>
              </button>

              <div className="text-center">
                <Link
                  href="/"
                  className="text-xs text-[#00F5D4] hover:underline font-extrabold uppercase tracking-widest font-heading inline-flex items-center gap-1"
                >
                  Back to home page
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (Tilted Collage with Floating Stickers) */}
        <div className="lg:col-span-7 hidden lg:flex items-center justify-center relative min-h-[500px]">
          
          {/* Collage Container */}
          <div className="grid grid-cols-2 gap-4 w-full max-w-[480px] rotate-[-4deg] hover:rotate-0 transition-transform duration-500 z-10">
            {COLLAGE_POSTERS.map((card, idx) => (
              <motion.div
                key={card.title}
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className="bg-[#2A1B5D]/40 backdrop-blur-sm p-2 pb-3.5 rounded-3xl border border-white/10 shadow-2xl hover:scale-105 hover:z-20 transition-all duration-300 relative group overflow-hidden"
              >
                <div className="aspect-[2/3] rounded-2xl overflow-hidden relative mb-2 bg-gray-900">
                  <img
                    src={card.poster}
                    alt={card.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                  <span className={`absolute top-2 left-2 px-2.5 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider ${card.stickerColor} shadow-md`}>
                    {card.sticker}
                  </span>
                </div>
                <div className="text-[10px] font-bold text-center text-gray-300 truncate px-1 font-heading">
                  {card.title}
                </div>
              </motion.div>
            ))}
          </div>

          {/* Floating Reaction Emojis */}
          <div className="absolute inset-0 pointer-events-none select-none z-20">
            <motion.div
              animate={{ y: [0, -12, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className="absolute right-[10%] top-[15%] text-4xl"
            >
              🍿
            </motion.div>
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
              className="absolute left-[15%] top-[-2%] text-3xl"
            >
              💖
            </motion.div>
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
              className="absolute right-[0%] bottom-[20%] text-3xl"
            >
              👍
            </motion.div>
            <motion.div
              animate={{ y: [0, 10, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
              className="absolute left-[-5%] bottom-[25%] text-3xl"
            >
              💬
            </motion.div>
          </div>
        </div>

      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0b071e] flex flex-col justify-center items-center font-black text-white font-heading gap-2">
          <div className="w-8 h-8 border-4 border-[#00BBF9] border-t-transparent rounded-full animate-spin"></div>
          <span className="text-[#00F5D4] animate-pulse">Loading Bingelyyy...</span>
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
