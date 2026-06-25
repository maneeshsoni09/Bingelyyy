"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import Navbar from "@/components/layout/navbar";
import {
  Sparkles,
  ArrowRight,
  Star,
  ThumbsUp,
  MessageSquare,
  Users,
  Tv,
  Heart,
  Flame,
  Plus,
  Compass,
  Zap,
  Play,
  Film,
  Smile,
  ShieldCheck,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// High quality poster database from TMDB
const HERO_COLLAGE = [
  {
    title: "Stranger Things",
    poster: "https://m.media-amazon.com/images/M/MV5BNjRiMTA4NWUtNmE0ZC00NGM0LWJhMDUtZWIzMDM5ZDIzNTg3XkEyXkFqcGc@._V1_QL75_UY562_CR35,0,380,562_.jpg",
    sticker: "🍿 BINGEING",
    stickerColor: "bg-[#F15BB5] text-white",
    rotate: -5,
  },
  {
    title: "Dune: Part Two",
    poster: "https://m.media-amazon.com/images/M/MV5BNTc0YmQxMjEtODI5MC00NjFiLTlkMWUtOGQ5NjFmYWUyZGJhXkEyXkFqcGc@._V1_QL75_UX380_CR0,0,380,562_.jpg",
    sticker: "🔥 MASTERPIECE",
    stickerColor: "bg-[#00BBF9] text-white",
    rotate: 3,
  },
  {
    title: "Demon Slayer",
    poster: "https://m.media-amazon.com/images/M/MV5BMTI3OTMyMjQ2OV5BMl5BanBnXkFtZTcwOTY3ODI0MQ@@._V1_SX300.jpg",
    sticker: "🎌 GOAT SHONEN",
    stickerColor: "bg-[#FEE440] text-gray-950",
    rotate: -4,
  },
  {
    title: "Jawan",
    poster: "https://m.media-amazon.com/images/M/MV5BMGExNGI1NDktOWI2Mi00NDM3LWIxMmQtNTQxYTgzMzI0MTA1XkEyXkFqcGc@._V1_SX300.jpg",
    sticker: "💥 MASS ACTION",
    stickerColor: "bg-red-500 text-white",
    rotate: 4,
  },
  {
    title: "Spider-Man",
    poster: "https://m.media-amazon.com/images/M/MV5BNThiZjA3MjItZGY5Ni00ZmJhLWEwN2EtOTBlYTA4Y2E0M2ZmXkEyXkFqcGc@._V1_SX300.jpg",
    sticker: "🕷️ SPIDER-VERSE",
    stickerColor: "bg-[#9B5DE5] text-white",
    rotate: -3,
  },
  {
    title: "Gangubai Kathiawadi",
    poster: "https://m.media-amazon.com/images/M/MV5BYjliYjA0MWUtMjVkNi00MDc0LTg1MDgtYWExNGM0OWQ1NjBhXkEyXkFqcGc@._V1_SX300.jpg",
    sticker: "👑 BOLLYWOOD GOAT",
    stickerColor: "bg-[#00F5D4] text-gray-950",
    rotate: 5,
  },
  {
    title: "The Wild Robot",
    poster: "https://m.media-amazon.com/images/M/MV5BZWNiZjVlZTUtNGUwYi00MjJmLTg2MDctNWEzYTJiMzY1ODc4XkEyXkFqcGc@._V1_SX300.jpg",
    sticker: "🤖 HEARTWARMING",
    stickerColor: "bg-[#FEE440] text-gray-950",
    rotate: -6,
  },
  {
    title: "Inside Out 2",
    poster: "https://m.media-amazon.com/images/M/MV5BYWY3MDE2Y2UtOTE3Zi00MGUzLTg2MTItZjE1ZWVkMGVlODRmXkEyXkFqcGc@._V1_SX300.jpg",
    sticker: "🧠 RELATABLE",
    stickerColor: "bg-[#F15BB5] text-white",
    rotate: 2,
  },
  {
    title: "The Boys",
    poster: "https://m.media-amazon.com/images/M/MV5BZjU4OWNiYzQtMzc1NS00NjZlLTgyYTctZWY4ZmEzMTkxYjA4XkEyXkFqcGc@._V1_QL75_UX380_CR0,4,380,562_.jpg",
    sticker: "🩸 DIABOLICAL",
    stickerColor: "bg-red-600 text-white",
    rotate: -5,
  },
];

const FEATURES = [
  {
    title: "Shared Watchlists",
    description: "Keep every recommendation in one colorful place.",
    emoji: "🎭",
    badgeColor: "bg-[#00BBF9]/10 text-[#00BBF9] border-[#00BBF9]/20",
    glow: "shadow-[0_0_30px_rgba(0,187,249,0.15)]",
  },
  {
    title: "Vote Together",
    description: "Let the group decide what wins movie night.",
    emoji: "🗳️",
    badgeColor: "bg-[#FEE440]/10 text-[#FEE440] border-[#FEE440]/20",
    glow: "shadow-[0_0_30px_rgba(254,228,64,0.15)]",
  },
  {
    title: "Tiny Discussions",
    description: "Talk about shows without losing messages.",
    emoji: "💬",
    badgeColor: "bg-[#F15BB5]/10 text-[#F15BB5] border-[#F15BB5]/20",
    glow: "shadow-[0_0_30px_rgba(241,91,181,0.15)]",
  },
  {
    title: "Live Updates",
    description: "See votes, comments, and additions instantly.",
    emoji: "⚡",
    badgeColor: "bg-[#00F5D4]/10 text-[#00F5D4] border-[#00F5D4]/20",
    glow: "shadow-[0_0_30px_rgba(0,245,212,0.15)]",
  },
  {
    title: "Track Progress",
    description: "Know what you've watched and what's next.",
    emoji: "🎯",
    badgeColor: "bg-[#9B5DE5]/10 text-[#9B5DE5] border-[#9B5DE5]/20",
    glow: "shadow-[0_0_30px_rgba(155,93,229,0.15)]",
  },
  {
    title: "Every Platform Welcome",
    description: "Netflix, Prime, Disney+, Anime, Bollywood, Hollywood, and more.",
    emoji: "🌎",
    badgeColor: "bg-white/10 text-white border-white/20",
    glow: "shadow-[0_0_30px_rgba(255,255,255,0.05)]",
  },
];

const WHO_IS_IT_FOR = [
  {
    title: "The Couple",
    description: "Save all your 'we should watch this' moments and decide date night instantly.",
    emoji: "💕",
    cardColor: "from-[#F15BB5]/20 to-[#9B5DE5]/20 border-[#F15BB5]/30 text-[#F15BB5]",
  },
  {
    title: "The Binge Squad",
    description: "For friend groups that can never agree on a show or movie to watch together.",
    emoji: "🍿",
    cardColor: "from-[#FEE440]/20 to-[#00BBF9]/20 border-[#FEE440]/30 text-[#FEE440]",
  },
  {
    title: "The Anime Addict",
    description: "Keep track of every subbed/dubbed recommendation from your weeb circle.",
    emoji: "🎌",
    cardColor: "from-orange-500/20 to-red-600/20 border-orange-500/30 text-orange-400",
  },
  {
    title: "The Movie Collector",
    description: "No more messy screenshots, forgotton notes apps, or scattered bookmarks.",
    emoji: "🎬",
    cardColor: "from-[#00F5D4]/20 to-[#00BBF9]/20 border-[#00F5D4]/30 text-[#00F5D4]",
  },
  {
    title: "The Recommendation Friend",
    description: "The crew guru who always knows exactly what show to binge next.",
    emoji: "⭐",
    cardColor: "from-[#9B5DE5]/20 to-[#F15BB5]/20 border-[#9B5DE5]/30 text-purple-300",
  },
];

const TRENDING_WALL = [
  {
    title: "Silo",
    poster: "https://m.media-amazon.com/images/M/MV5BNjA5ODM4YTEtNDcxZi00N2ViLTg0MTgtNGQxNjBjZWY5YTk3XkEyXkFqcGc@._V1_QL75_UX380_CR0,4,380,562_.jpg",
    rating: "4.8",
    genres: ["Sci-Fi", "Drama"],
    platform: "Apple TV+",
    platformColor: "bg-gray-800 text-white border-gray-700",
  },
  {
    title: "Mirzapur",
    poster: "https://m.media-amazon.com/images/M/MV5BZTFjMzMxZTUtYTMyNy00OWNhLTk4ODQtNGI1NjI1NjJhMzc3XkEyXkFqcGc@._V1_SX300.jpg",
    rating: "4.7",
    genres: ["Action", "Crime"],
    platform: "Prime Video",
    platformColor: "bg-blue-600/20 text-blue-400 border-blue-500/30",
  },
  {
    title: "Wednesday",
    poster: "https://m.media-amazon.com/images/M/MV5BY2E1NDI5OWEtODJmYi00Nzg2LWI4MjUtODFiMTU2YWViOTU3XkEyXkFqcGc@._V1_QL75_UX380_CR0,0,380,562_.jpg",
    rating: "4.6",
    genres: ["Mystery", "Fantasy"],
    platform: "Netflix",
    platformColor: "bg-red-600/20 text-red-400 border-red-500/30",
  },
  {
    title: "Panchayat",
    poster: "https://m.media-amazon.com/images/M/MV5BYzkwZGNkYTctZDc2MS00OWM2LWI2NTUtMTM2ZGMzMTY0N2Q1XkEyXkFqcGc@._V1_SX300.jpg",
    rating: "4.9",
    genres: ["Comedy", "Drama"],
    platform: "Prime Video",
    platformColor: "bg-blue-600/20 text-blue-400 border-blue-500/30",
  },
  {
    title: "Spy x Family",
    poster: "https://m.media-amazon.com/images/M/MV5BZDkwNjc0NWEtNzJlOC00N2YwLTk4MjktZGFlZDE2Y2QzOWI0XkEyXkFqcGc@._V1_SX300.jpg",
    rating: "4.8",
    genres: ["Anime", "Action"],
    platform: "Crunchyroll",
    platformColor: "bg-orange-600/20 text-orange-400 border-orange-500/30",
  },
  {
    title: "12th Fail",
    poster: "https://m.media-amazon.com/images/M/MV5BNTE3OTIxZDYtNjA0NC00N2YxLTg1NGQtOTYxNmZkMDkwOWNjXkEyXkFqcGc@._V1_SX300.jpg",
    rating: "5.0",
    genres: ["Biography", "Drama"],
    platform: "Hotstar",
    platformColor: "bg-[#00BBF9]/20 text-[#00BBF9] border-[#00BBF9]/30",
  },
  {
    title: "The Bear",
    poster: "https://m.media-amazon.com/images/M/MV5BYWZhNDZiMzAtZmZlYS00MWFmLWE2MWEtNDAxZTZiN2U4Y2U2XkEyXkFqcGc@._V1_SX300.jpg",
    rating: "4.7",
    genres: ["Drama", "Comedy"],
    platform: "Hulu",
    platformColor: "bg-[#00F5D4]/20 text-[#00F5D4] border-[#00F5D4]/30",
  },
];

const WATCHERS_ACTIVITY = [
  {
    name: "Kanishka",
    action: "Watching Stranger Things S4",
    poster: "https://m.media-amazon.com/images/M/MV5BNjRiMTA4NWUtNmE0ZC00NGM0LWJhMDUtZWIzMDM5ZDIzNTg3XkEyXkFqcGc@._V1_QL75_UY562_CR35,0,380,562_.jpg",
    avatarBg: "from-[#00BBF9] to-[#9B5DE5]",
  },
  {
    name: "Maneesh",
    action: "Added Dune: Part Two",
    poster: "https://m.media-amazon.com/images/M/MV5BNTc0YmQxMjEtODI5MC00NjFiLTlkMWUtOGQ5NjFmYWUyZGJhXkEyXkFqcGc@._V1_QL75_UX380_CR0,0,380,562_.jpg",
    avatarBg: "from-[#F15BB5] to-[#9B5DE5]",
  },
  {
    name: "Alia",
    action: "Voted for Jawan",
    poster: "https://m.media-amazon.com/images/M/MV5BMGExNGI1NDktOWI2Mi00NDM3LWIxMmQtNTQxYTgzMzI0MTA1XkEyXkFqcGc@._V1_SX300.jpg",
    avatarBg: "from-[#00F5D4] to-[#00BBF9]",
  },
  {
    name: "Rhythm",
    action: "Commented on Demon Slayer",
    poster: "https://m.media-amazon.com/images/M/MV5BMTI3OTMyMjQ2OV5BMl5BanBnXkFtZTcwOTY3ODI0MQ@@._V1_SX300.jpg",
    avatarBg: "from-[#FEE440] to-[#F15BB5]",
  },
  {
    name: "Anjali",
    action: "Added Inside Out 2",
    poster: "https://m.media-amazon.com/images/M/MV5BYWY3MDE2Y2UtOTE3Zi00MGUzLTg2MTItZjE1ZWVkMGVlODRmXkEyXkFqcGc@._V1_SX300.jpg",
    avatarBg: "from-orange-500 to-red-600",
  },
  {
    name: "Harish",
    action: "Watching Mirzapur S3",
    poster: "https://m.media-amazon.com/images/M/MV5BZTFjMzMxZTUtYTMyNy00OWNhLTk4ODQtNGI1NjI1NjJhMzc3XkEyXkFqcGc@._V1_SX300.jpg",
    avatarBg: "from-[#9B5DE5] to-[#00F5D4]",
  },
];

const WEEKEND_WATCHLIST = [
  {
    title: "Kill",
    genre: "Action",
    year: "2024",
    duration: "1h 45m",
    poster: "https://m.media-amazon.com/images/M/MV5BZjI1ZjM3NjUtYTc1Ni00ODJmLWI5YjQtMWZiZTAyNTFiZGY1XkEyXkFqcGc@._V1_SX300.jpg",
    votes: 28,
    comments: 12,
    progress: 80,
  },
  {
    title: "One Piece",
    genre: "Anime",
    year: "Ongoing",
    duration: "24m",
    poster: "https://m.media-amazon.com/images/M/MV5BMTNjNGU4NTUtYmVjMy00YjRiLTkxMWUtNzZkMDNiYjZhNmViXkEyXkFqcGc@._V1_QL75_UY562_CR15,0,380,562_.jpg",
    votes: 45,
    comments: 18,
    progress: 95,
  },
  {
    title: "Friends",
    genre: "Comedy",
    year: "10 Seasons",
    duration: "22m",
    poster: "https://m.media-amazon.com/images/M/MV5BOTU2YmM5ZjctOGVlMC00YTczLTljM2MtYjhlNGI5YWMyZjFkXkEyXkFqcGc@._V1_QL75_UY562_CR1,0,380,562_.jpg",
    votes: 38,
    comments: 24,
    progress: 50,
  },
  {
    title: "The Queen's Gambit",
    genre: "Drama",
    year: "Limited Series",
    duration: "7 Episodes",
    poster: "https://m.media-amazon.com/images/M/MV5BMmRlNjQxNWQtMjk1OS00N2QxLTk0YWQtMzRhYjY5YTFhNjMxXkEyXkFqcGc@._V1_QL75_UX380_CR0,0,380,562_.jpg",
    votes: 32,
    comments: 14,
    progress: 100,
  },
];

export default function RedesignedLandingPage() {
  const router = useRouter();
  const supabase = createClient();
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [watchlistVotes, setWatchlistVotes] = useState<Record<string, number>>({
    "Kill": 28,
    "One Piece": 45,
    "Friends": 38,
    "The Queen's Gambit": 32,
  });
  const [userVoted, setUserVoted] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const getSession = async () => {
      const {
        data: { session: currentSession },
      } = await supabase.auth.getSession();
      setSession(currentSession);
      setLoading(false);
      if (currentSession) {
        router.push("/dashboard");
      }
    };
    getSession();
  }, [supabase, router]);

  const handleWatchlistVote = (title: string) => {
    const isVoted = userVoted[title];
    setWatchlistVotes((prev) => ({
      ...prev,
      [title]: prev[title] + (isVoted ? -1 : 1),
    }));
    setUserVoted((prev) => ({
      ...prev,
      [title]: !isVoted,
    }));
  };

  return (
    <div className="bg-[#0b071e] min-h-screen flex flex-col text-white selection:bg-[#F15BB5] selection:text-white overflow-x-hidden font-body antialiased relative">
      {/* Decorative backdrop glow elements */}
      <div className="absolute top-1/4 left-0 w-[500px] h-[500px] bg-[#9B5DE5]/10 rounded-full blur-[140px] -z-10" />
      <div className="absolute top-1/2 right-0 w-[600px] h-[600px] bg-[#00BBF9]/10 rounded-full blur-[160px] -z-10" />
      <div className="absolute bottom-10 left-1/4 w-[400px] h-[400px] bg-[#F15BB5]/10 rounded-full blur-[120px] -z-10" />

      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-28 pb-24 md:pt-36 md:pb-36 flex flex-col justify-center overflow-visible">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10">
          <div className="grid lg:grid-cols-12 gap-12 items-center text-left">

            {/* Left Column (Hero content) */}
            <div className="lg:col-span-6 space-y-8">
              {/* Headline */}
              <motion.h1
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="text-5xl sm:text-6xl md:text-7xl font-black leading-tight font-heading tracking-tight text-white"
              >
                Your next obsession <br />
                is already on <br />
                <span className="text-[#FEE440] italic relative inline-block">
                  someone's mind.
                </span>
              </motion.h1>

              {/* Subheadline */}
              <motion.p
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="text-lg sm:text-xl text-gray-300 font-medium leading-relaxed font-heading max-w-lg"
              >
                Bring together Netflix, Prime Video, anime, Bollywood, Hollywood, and every
                "you <span className="font-extrabold text-[#F15BB5] italic">HAVE</span> to watch this" recommendation in one colorful place.
              </motion.p>

              {/* CTAs */}
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.3 }}
                className="flex flex-col sm:flex-row gap-4 pt-2"
              >
                {!loading && session ? (
                  <Link
                    href="/dashboard"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-10 py-5 rounded-[28px] text-base font-black bg-gradient-to-r from-[#00BBF9] via-[#9B5DE5] to-[#F15BB5] text-white shadow-[0_8px_30px_rgba(0,187,249,0.3)] hover:scale-105 hover:shadow-[0_8px_35px_rgba(241,91,181,0.5)] transition-all duration-300"
                  >
                    Go to Dashboard
                    <ArrowRight className="w-5 h-5" />
                  </Link>
                ) : (
                  <Link
                    href="/login"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-10 py-5 rounded-[28px] text-base font-black bg-[#FEE440] text-gray-950 hover:bg-[#ffe75c] shadow-[0_8px_30px_rgba(254,228,64,0.25)] hover:scale-105 transition-all duration-300"
                  >
                    Start Watching Together
                    <ArrowRight className="w-5 h-5 text-gray-950" />
                  </Link>
                )}
              </motion.div>

              {/* Mascot Companion Card */}
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.35 }}
                className="flex items-center gap-4 p-4 bg-white/5 border border-white/10 rounded-[24px] max-w-md shadow-md backdrop-blur-sm"
              >
                <div className="w-14 h-14 rounded-full overflow-hidden bg-white border-2 border-[#00F5D4] shrink-0 shadow-lg">
                  <img
                    src="/mascot.png"
                    alt="Clara Mascot Guide"
                    className="w-full h-full object-cover object-top scale-110"
                  />
                </div>
                <div className="text-left space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-white font-heading tracking-wide uppercase">Clara &bull; Watch Guide</span>
                    <span className="text-xs">🍿</span>
                  </div>
                  <p className="text-xs text-gray-300 font-medium leading-relaxed">
                    "Hey! I'm here to help you coordinate watchlists. Let's find your next obsession!"
                  </p>
                </div>
              </motion.div>


            </div>

            {/* Right Column (Tilted Poster Collage with Mascot) */}
            <div className="lg:col-span-6 relative mt-16 lg:mt-0 flex items-center justify-center min-h-[500px]">

              {/* Tilted Collage Container */}
              <div className="grid grid-cols-3 gap-3 w-full max-w-[460px] rotate-[-5deg] hover:rotate-0 transition-transform duration-500 relative z-10">
                {HERO_COLLAGE.map((card, idx) => (
                  <motion.div
                    key={card.title}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.4, delay: idx * 0.05 }}
                    className="bg-[#2A1B5D]/40 backdrop-blur-sm p-1.5 pb-2.5 rounded-2xl border border-white/10 shadow-lg hover:scale-105 hover:z-20 transition-all duration-300 relative group overflow-hidden"
                  >
                    <div className="aspect-[2/3] rounded-xl overflow-hidden relative mb-1.5 bg-gray-900">
                      <img
                        src={card.poster}
                        alt={card.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      />
                      <span className={`absolute -top-1 -left-1 px-1.5 py-0.5 rounded-full text-[6px] font-black uppercase tracking-wider ${card.stickerColor} shadow-md`}>
                        {card.sticker.split(" ")[0]}
                      </span>
                    </div>
                    <div className="text-[9px] font-bold text-center text-gray-300 truncate px-0.5 font-heading">
                      {card.title}
                    </div>
                  </motion.div>
                ))}
              </div>


              {/* Floating Reaction Emojis */}
              <div className="absolute inset-0 pointer-events-none select-none z-20">
                <motion.div
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute right-[5%] top-[10%] text-4xl"
                >
                  🍿
                </motion.div>
                <motion.div
                  animate={{ y: [0, 8, 0] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
                  className="absolute left-[20%] top-[-5%] text-3xl"
                >
                  💖
                </motion.div>
                <motion.div
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
                  className="absolute right-[-2%] bottom-[15%] text-3xl"
                >
                  👍
                </motion.div>
                <motion.div
                  animate={{ y: [0, 10, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
                  className="absolute left-[-15%] bottom-[30%] text-3xl"
                >
                  💬
                </motion.div>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* Built for every kind of watcher Section */}
      <section id="who-is-it-for" className="py-20 bg-[#161032] border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <h2 className="text-3xl sm:text-5xl font-black font-heading tracking-tight">
              Built for every kind of watcher.
            </h2>
            <p className="text-sm sm:text-base text-gray-400 font-semibold font-heading">
              Because nobody watches movies the exact same way.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {WHO_IS_IT_FOR.map((watcher) => (
              <motion.div
                key={watcher.title}
                whileHover={{ scale: 1.03 }}
                className={`bg-gradient-to-b ${watcher.cardColor} p-6 rounded-[28px] border-2 flex flex-col justify-between text-left space-y-6 shadow-md transition-all duration-200`}
              >
                <div className="space-y-3">
                  <div className="flex justify-between items-start">
                    <span className="text-4xl inline-block">{watcher.emoji}</span>
                  </div>
                  <h3 className="text-lg font-extrabold font-heading text-white">{watcher.title}</h3>
                  <p className="text-xs text-gray-300 font-medium leading-relaxed">{watcher.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Trending Recommendations Section */}
      <section className="py-20 bg-[#1A1045] border-t border-white/5 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="flex justify-between items-end mb-10">
            <div className="space-y-2 text-left">
              <div className="flex items-center gap-2">
                <h2 className="text-3xl sm:text-5xl font-black font-heading tracking-tight text-white">
                  Trending Recommendations
                </h2>
                <span className="text-3xl">🔥</span>
              </div>
              <p className="text-sm text-gray-400 font-semibold font-heading">
                See what groups around the world are adding right now.
              </p>
            </div>
            <Link href="/trending" className="inline-flex items-center gap-1.5 text-sm font-black text-[#00F5D4] hover:underline font-heading">
              See All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Horizontal Scrollable Container */}
          <div className="flex gap-6 overflow-x-auto pb-6 pt-2 snap-x snap-mandatory scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
            {TRENDING_WALL.map((item) => (
              <div
                key={item.title}
                className="w-[200px] sm:w-[240px] shrink-0 bg-[#2A1B5D] rounded-3xl border-2 border-white/10 overflow-hidden shadow-lg hover:scale-[1.03] transition-all duration-300 flex flex-col justify-between snap-start group relative"
              >
                {/* Poster Container */}
                <div className="aspect-[2/3] relative overflow-hidden bg-gray-900">
                  <img
                    src={item.poster}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {/* Platform Badge */}
                  <span className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider border ${item.platformColor} shadow-md`}>
                    {item.platform}
                  </span>

                  {/* Rating Badge */}
                  <span className="absolute top-3 right-3 px-2 py-1 bg-gray-950/80 border border-white/10 rounded-full text-[10px] font-black text-[#FEE440] shadow-md flex items-center gap-0.5">
                    ★ {item.rating}
                  </span>

                  {/* Hover Quick Add Action Overlaid */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                    <button className="w-12 h-12 rounded-full bg-[#00F5D4] hover:bg-[#00e1c3] text-gray-950 flex items-center justify-center shadow-lg hover:scale-110 transition-transform">
                      <Plus className="w-6 h-6 stroke-[3]" />
                    </button>
                  </div>
                </div>

                {/* Info Container */}
                <div className="p-4 space-y-2 text-left flex-1 flex flex-col justify-between">
                  <h4 className="font-extrabold text-white text-base truncate font-heading">{item.title}</h4>

                  <div className="flex flex-wrap gap-1.5">
                    {item.genres.map((genre) => (
                      <span
                        key={genre}
                        className="px-2 py-0.5 bg-white/5 border border-white/10 rounded-full text-[9px] font-bold text-gray-300"
                      >
                        {genre}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* Weekend Watchlist & Social Activity (Side-by-Side) */}
      <section id="watchlist-demo" className="py-20 bg-[#231942] border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="grid lg:grid-cols-12 gap-10">

            {/* Left Side: Weekend Watchlist (Grid of Cards) */}
            <div className="lg:col-span-8 space-y-8 text-left">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-3xl sm:text-5xl font-black font-heading tracking-tight text-white">
                    Your Weekend Watchlist
                  </h2>
                  <span className="text-3xl">🍿</span>
                </div>
                <p className="text-sm text-gray-400 font-semibold font-heading">
                  Decide together what wins the movie night.
                </p>
              </div>

              {/* Grid of Watchlist Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {WEEKEND_WATCHLIST.map((item) => (
                  <div
                    key={item.title}
                    className="bg-[#2A1B5D] rounded-[24px] border border-white/10 overflow-hidden shadow-xl hover:scale-[1.02] hover:border-white/20 transition-all duration-300 flex flex-col justify-between group"
                  >
                    {/* Tall Poster Cover */}
                    <div className="aspect-[2/3] relative overflow-hidden bg-gray-900">
                      <img
                        src={item.poster}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {/* Genre Tag */}
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 bg-gray-950/80 border border-white/10 rounded-full text-[8px] font-black text-[#00F5D4] shadow-md">
                        {item.genre}
                      </span>
                    </div>

                    {/* Card Content */}
                    <div className="p-3.5 space-y-3 flex-1 flex flex-col justify-between text-left">
                      <div className="space-y-1">
                        <h3 className="text-sm font-extrabold font-heading text-white truncate">{item.title}</h3>
                        <p className="text-[10px] text-gray-400 font-semibold font-heading">
                          {item.year} &bull; {item.duration}
                        </p>

                        {/* Progress Indicator */}
                        {item.progress !== undefined && (
                          <div className="space-y-1 pt-1">
                            <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-[#00BBF9] to-[#00F5D4] rounded-full"
                                style={{ width: `${item.progress}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Vote & Comment Actions */}
                      <div className="flex justify-between items-center border-t border-white/5 pt-2.5">
                        {/* Crew avatars */}
                        <div className="flex -space-x-1.5">
                          <div className="w-4.5 h-4.5 rounded-full border border-[#2A1B5D] bg-[#00BBF9] flex items-center justify-center text-[6px] font-black text-white">K</div>
                          <div className="w-4.5 h-4.5 rounded-full border border-[#2A1B5D] bg-[#F15BB5] flex items-center justify-center text-[6px] font-black text-white">M</div>
                          <div className="w-4.5 h-4.5 rounded-full border border-[#2A1B5D] bg-[#00F5D4] flex items-center justify-center text-[6px] font-black text-gray-950">A</div>
                          <div className="w-4.5 h-4.5 rounded-full border border-[#2A1B5D] bg-white/10 flex items-center justify-center text-[6px] font-bold text-gray-300">
                            +{item.title === "Kill" ? 3 : item.title === "One Piece" ? 5 : item.title === "Friends" ? 2 : 4}
                          </div>
                        </div>

                        {/* Votes & comments counts */}
                        <div className="flex gap-2 text-[9px] font-bold text-gray-300">
                          <button
                            onClick={() => handleWatchlistVote(item.title)}
                            className={`flex items-center gap-0.5 hover:text-[#00F5D4] transition-colors ${userVoted[item.title] ? "text-[#00F5D4]" : ""}`}
                          >
                            <ThumbsUp className={`w-3 h-3 ${userVoted[item.title] ? "fill-[#00F5D4] text-[#00F5D4]" : "text-gray-400"}`} />
                            {watchlistVotes[item.title]}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Side: Who's Watching What (Social Feed Sidebar) */}
            <div className="lg:col-span-4 space-y-6 text-left">
              <div className="space-y-1">
                <h3 className="text-2xl font-black font-heading text-white tracking-tight">
                  Who's Watching What?
                </h3>
                <p className="text-xs text-gray-400 font-semibold font-heading">
                  Real-time friend activity & reactions.
                </p>
              </div>

              {/* Activity List Container */}
              <div className="bg-[#2A1B5D] rounded-[32px] border-2 border-white/10 p-5 space-y-3.5 shadow-xl">
                {WATCHERS_ACTIVITY.map((watcher) => (
                  <div
                    key={watcher.name}
                    className="flex justify-between items-center gap-3 p-3 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 transition-colors duration-200"
                  >
                    {/* Watcher Info */}
                    <div className="flex items-center gap-3">
                      {/* Avatar */}
                      <div className={`w-8 h-8 rounded-full bg-gradient-to-tr ${watcher.avatarBg} flex items-center justify-center font-black text-xs text-white shadow-md shrink-0 font-heading`}>
                        {watcher.name[0]}
                      </div>

                      {/* Activity Details */}
                      <div>
                        <h4 className="font-extrabold text-white text-xs font-heading">{watcher.name}</h4>
                        <p className="text-[10px] text-gray-300 font-medium leading-tight mt-0.5">
                          {watcher.action}
                        </p>
                      </div>
                    </div>

                    {/* Mini Poster Thumbnail */}
                    <div className="w-8 h-12 rounded-md overflow-hidden bg-gray-900 border border-white/10 shrink-0 shadow-sm">
                      <img
                        src={watcher.poster}
                        alt="Thumbnail"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      </section>



      {/* CTA Final Invitation */}
      <section className="py-24 bg-[#1A1045] relative">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-[#2A1B5D] to-[#231942] rounded-[32px] p-8 md:p-16 text-center text-white relative overflow-hidden border-2 border-white/10 shadow-2xl">
            {/* SVG Background Elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#00BBF9] rounded-full filter blur-3xl opacity-10 -mr-20 -mt-20" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-[#F15BB5] rounded-full filter blur-3xl opacity-10 -ml-20 -mb-20" />

            <div className="relative z-10 space-y-6 max-w-2xl mx-auto">
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-black font-heading tracking-tight leading-tight">
                Start your first <br /> collaborative watchlist.
              </h2>
              <p className="text-gray-300 font-medium text-base sm:text-lg font-heading">
                Decide what to watch next with your crew in seconds. Setting up takes 30 seconds.
              </p>
              <div>
                {!loading && session ? (
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-2 px-10 py-5 rounded-[28px] text-base font-black bg-gradient-to-r from-[#00BBF9] to-[#9B5DE5] text-white hover:scale-105 hover:shadow-[0_0_20px_rgba(0,187,249,0.3)] transition-all shadow-md font-heading"
                  >
                    Go to Dashboard
                    <ArrowRight className="w-5 h-5" />
                  </Link>
                ) : (
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 px-10 py-5 rounded-[28px] text-base font-black bg-[#FEE440] text-gray-950 hover:bg-[#ffe75c] hover:scale-105 hover:shadow-[0_0_20px_rgba(254,228,64,0.3)] transition-all shadow-md font-heading"
                  >
                    Continue with Google
                    <ArrowRight className="w-5 h-5 text-gray-950" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0b071e] border-t border-white/5 py-16 text-center text-sm text-gray-500 mt-auto relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <p className="text-gray-300 text-base">
            <span className="font-heading font-extrabold text-white text-lg">Bingelyyy</span> &bull; Decide together.
          </p>
          <p className="text-xs text-gray-400 font-medium leading-relaxed max-w-xs mx-auto">
            A collaborative watchlist for you and your friends. Pick, vote, and decide what to watch next together.
          </p>
          <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mt-4">
            <span className="font-heading">Bingelyyy</span> &copy; {new Date().getFullYear()} - All Rights Reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
