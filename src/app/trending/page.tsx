"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Star, Plus } from "lucide-react";
import { motion } from "framer-motion";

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
  {
    title: "Stranger Things",
    poster: "https://m.media-amazon.com/images/M/MV5BNjRiMTA4NWUtNmE0ZC00NGM0LWJhMDUtZWIzMDM5ZDIzNTg3XkEyXkFqcGc@._V1_QL75_UY562_CR35,0,380,562_.jpg",
    rating: "4.8",
    genres: ["Sci-Fi", "Drama", "Mystery"],
    platform: "Netflix",
    platformColor: "bg-red-600/20 text-red-400 border-red-500/30",
  },
  {
    title: "Dune: Part Two",
    poster: "https://m.media-amazon.com/images/M/MV5BNTc0YmQxMjEtODI5MC00NjFiLTlkMWUtOGQ5NjFmYWUyZGJhXkEyXkFqcGc@._V1_QL75_UX380_CR0,0,380,562_.jpg",
    rating: "4.9",
    genres: ["Sci-Fi", "Adventure"],
    platform: "Max",
    platformColor: "bg-blue-600/20 text-blue-400 border-blue-500/30",
  },
  {
    title: "Demon Slayer",
    poster: "https://m.media-amazon.com/images/M/MV5BMTI3OTMyMjQ2OV5BMl5BanBnXkFtZTcwOTY3ODI0MQ@@._V1_SX300.jpg",
    rating: "4.7",
    genres: ["Anime", "Action"],
    platform: "Crunchyroll",
    platformColor: "bg-orange-600/20 text-orange-400 border-orange-500/30",
  },
  {
    title: "Jawan",
    poster: "https://m.media-amazon.com/images/M/MV5BMGExNGI1NDktOWI2Mi00NDM3LWIxMmQtNTQxYTgzMzI0MTA1XkEyXkFqcGc@._V1_SX300.jpg",
    rating: "4.6",
    genres: ["Action", "Thriller"],
    platform: "Netflix",
    platformColor: "bg-red-600/20 text-red-400 border-red-500/30",
  },
  {
    title: "Spider-Man: Spider-Verse",
    poster: "https://m.media-amazon.com/images/M/MV5BNThiZjA3MjItZGY5Ni00ZmJhLWEwN2EtOTBlYTA4Y2E0M2ZmXkEyXkFqcGc@._V1_SX300.jpg",
    rating: "4.9",
    genres: ["Animation", "Action", "Sci-Fi"],
    platform: "Netflix",
    platformColor: "bg-red-600/20 text-red-400 border-red-500/30",
  },
  {
    title: "Gangubai Kathiawadi",
    poster: "https://m.media-amazon.com/images/M/MV5BYjliYjA0MWUtMjVkNi00MDc0LTg1MDgtYWExNGM0OWQ1NjBhXkEyXkFqcGc@._V1_SX300.jpg",
    rating: "4.5",
    genres: ["Biography", "Drama"],
    platform: "Netflix",
    platformColor: "bg-red-600/20 text-red-400 border-red-500/30",
  },
  {
    title: "The Wild Robot",
    poster: "https://m.media-amazon.com/images/M/MV5BZWNiZjVlZTUtNGUwYi00MjJmLTg2MDctNWEzYTJiMzY1ODc4XkEyXkFqcGc@._V1_SX300.jpg",
    rating: "4.8",
    genres: ["Animation", "Sci-Fi"],
    platform: "Peacock",
    platformColor: "bg-yellow-600/20 text-yellow-400 border-yellow-500/30",
  },
  {
    title: "Inside Out 2",
    poster: "https://m.media-amazon.com/images/M/MV5BYWY3MDE2Y2UtOTE3Zi00MGUzLTg2MTItZjE1ZWVkMGVlODRmXkEyXkFqcGc@._V1_SX300.jpg",
    rating: "4.6",
    genres: ["Animation", "Comedy"],
    platform: "Disney+",
    platformColor: "bg-blue-600/20 text-blue-400 border-blue-500/30",
  },
  {
    title: "The Boys",
    poster: "https://m.media-amazon.com/images/M/MV5BZjU4OWNiYzQtMzc1NS00NjZlLTgyYTctZWY4ZmEzMTkxYjA4XkEyXkFqcGc@._V1_QL75_UX380_CR0,4,380,562_.jpg",
    rating: "4.8",
    genres: ["Action", "Drama"],
    platform: "Prime Video",
    platformColor: "bg-blue-600/20 text-blue-400 border-blue-500/30",
  },
  {
    title: "Kill",
    poster: "https://m.media-amazon.com/images/M/MV5BZjI1ZjM3NjUtYTc1Ni00ODJmLWI5YjQtMWZiZTAyNTFiZGY1XkEyXkFqcGc@._V1_SX300.jpg",
    rating: "4.5",
    genres: ["Action", "Thriller"],
    platform: "Hotstar",
    platformColor: "bg-[#00BBF9]/20 text-[#00BBF9] border-[#00BBF9]/30",
  },
  {
    title: "One Piece",
    poster: "https://m.media-amazon.com/images/M/MV5BMTNjNGU4NTUtYmVjMy00YjRiLTkxMWUtNzZkMDNiYjZhNmViXkEyXkFqcGc@._V1_QL75_UY562_CR15,0,380,562_.jpg",
    rating: "4.9",
    genres: ["Anime", "Adventure"],
    platform: "Crunchyroll",
    platformColor: "bg-orange-600/20 text-orange-400 border-orange-500/30",
  },
  {
    title: "Friends",
    poster: "https://m.media-amazon.com/images/M/MV5BOTU2YmM5ZjctOGVlMC00YTczLTljM2MtYjhlNGI5YWMyZjFkXkEyXkFqcGc@._V1_QL75_UY562_CR1,0,380,562_.jpg",
    rating: "4.9",
    genres: ["Comedy", "Romance"],
    platform: "Netflix",
    platformColor: "bg-red-600/20 text-red-400 border-red-500/30",
  },
  {
    title: "The Queen's Gambit",
    poster: "https://m.media-amazon.com/images/M/MV5BMmRlNjQxNWQtMjk1OS00N2QxLTk0YWQtMzRhYjY5YTFhNjMxXkEyXkFqcGc@._V1_QL75_UX380_CR0,0,380,562_.jpg",
    rating: "4.7",
    genres: ["Drama", "Mystery"],
    platform: "Netflix",
    platformColor: "bg-red-600/20 text-red-400 border-red-500/30",
  },
];

export default function TrendingPage() {
  return (
    <div className="bg-[#0b071e] min-h-screen text-white selection:bg-[#F15BB5] selection:text-white font-body antialiased relative pb-20">
      {/* Decorative backdrop glow elements */}
      <div className="absolute top-1/4 left-0 w-[500px] h-[500px] bg-[#9B5DE5]/10 rounded-full blur-[140px] -z-10" />
      <div className="absolute top-1/2 right-0 w-[600px] h-[600px] bg-[#00BBF9]/10 rounded-full blur-[160px] -z-10" />

      {/* Clean Floating Header */}
      <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-24 flex items-center justify-between">
        <Link href="/" className="flex items-center group">
          <span className="font-storyline text-4xl sm:text-5xl font-normal tracking-wide text-white hover:text-[#00F5D4] transition-colors duration-200">
            Bingelyyy
          </span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-black bg-white/5 border border-white/10 hover:bg-white/10 transition-all font-heading"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <div className="space-y-3 text-left mb-12 border-b border-white/5 pb-8">
          <div className="flex items-center gap-3">
            <h1 className="text-4xl sm:text-5xl font-black font-heading tracking-tight text-white">
              Trending Recommendations
            </h1>
            <span className="text-4xl">🔥</span>
          </div>
          <p className="text-sm sm:text-base text-gray-400 font-semibold font-heading">
            Discover the most highly upvoted and talked-about movies and shows in the Bingelyyy community.
          </p>
        </div>

        {/* Responsive Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
          {TRENDING_WALL.map((item, idx) => (
            <motion.div
              key={item.title}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.4, delay: idx * 0.05 }}
              className="bg-[#2A1B5D] rounded-3xl border-2 border-white/10 overflow-hidden shadow-lg hover:scale-[1.03] transition-all duration-300 flex flex-col justify-between group relative"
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
                  <button className="w-10 h-10 rounded-full bg-[#00F5D4] hover:bg-[#00e1c3] text-gray-950 flex items-center justify-center shadow-lg hover:scale-110 transition-transform">
                    <Plus className="w-5 h-5 stroke-[3]" />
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
            </motion.div>
          ))}
        </div>
      </main>
    </div>
  );
}
