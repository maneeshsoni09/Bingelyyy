"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { Sparkles, User, AlertCircle, Check, ArrowRight } from "lucide-react";

const AVATAR_SEEDS = [
  "Alice",
  "Bob",
  "Charlie",
  "David",
  "Emma",
  "Jack",
  "Leo",
  "Maya",
  "Sophia",
  "Oliver",
  "Luna",
  "Milo",
];

const GENRES = [
  "Action",
  "Thriller",
  "Sci-Fi",
  "Romance",
  "Anime",
  "Comedy",
  "Horror",
  "Documentary",
];

const PLATFORMS = [
  "Netflix",
  "Prime Video",
  "Disney+",
  "Crunchyroll",
  "Apple TV+",
  "YouTube",
];

export default function OnboardingClient() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState("");
  const [customSeed, setCustomSeed] = useState("");
  const [favoriteGenres, setFavoriteGenres] = useState<string[]>([]);
  const [favoritePlatforms, setFavoritePlatforms] = useState<string[]>([]);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    async function loadProfile() {
      try {
        const {
          data: { user: currentUser },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !currentUser) {
          router.push("/login");
          return;
        }

        setUser(currentUser);

        // Fetch existing profile
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", currentUser.id)
          .maybeSingle();

        if (profile) {
          if (profile.onboarding_completed) {
            router.push("/dashboard");
            return;
          }
          setDisplayName(profile.name || "");
          setUsername(profile.username || "");
          setSelectedAvatar(profile.avatar_url || "");
          setFavoriteGenres(profile.favorite_genres || []);
          setFavoritePlatforms(profile.favorite_platforms || []);
        } else {
          // Default fallbacks from oauth or email
          const fallbackName =
            currentUser.user_metadata?.full_name ||
            currentUser.user_metadata?.name ||
            currentUser.email?.split("@")[0] ||
            "";
          const fallbackUsername =
            currentUser.user_metadata?.preferred_username ||
            currentUser.email?.split("@")[0] ||
            "";
          setDisplayName(fallbackName);
          setUsername(fallbackUsername);
          setSelectedAvatar(
            currentUser.user_metadata?.avatar_url ||
              `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(fallbackName || currentUser.id)}`
          );
        }
      } catch (error) {
        console.error("Failed to load user profile", error);
        setMessage({ text: "Failed to load user session. Please try logging in again.", isError: true });
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [router, supabase]);

  const handleSelectPreset = (seed: string) => {
    setSelectedAvatar(`https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(seed)}`);
    setCustomSeed("");
  };

  const handleCustomSeedChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const seed = e.target.value;
    setCustomSeed(seed);
    if (seed.trim()) {
      setSelectedAvatar(`https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(seed.trim())}`);
    }
  };

  const toggleGenre = (genre: string) => {
    setFavoriteGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const togglePlatform = (platform: string) => {
    setFavoritePlatforms((prev) =>
      prev.includes(platform) ? prev.filter((p) => p !== platform) : [...prev, platform]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!displayName.trim()) {
      setMessage({ text: "Please enter a display name.", isError: true });
      return;
    }

    if (!username.trim()) {
      setMessage({ text: "Please enter a username.", isError: true });
      return;
    }

    setSaving(true);
    setMessage(null);

    const profileData = {
      id: user.id,
      name: displayName.trim(),
      username: username.trim().toLowerCase(),
      email: user.email,
      avatar_url: selectedAvatar,
      favorite_genres: favoriteGenres,
      favorite_platforms: favoritePlatforms,
      onboarding_completed: true,
    };

    try {
      // Create or update the user profile record
      const { error: upsertError } = await supabase
        .from("profiles")
        .upsert(profileData, { onConflict: "id" });

      if (upsertError) {
        throw upsertError;
      }

      // Verify the record exists in Supabase
      const { data: verifiedProfile, error: verifyError } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", user.id)
        .maybeSingle();

      if (verifyError || !verifiedProfile) {
        throw new Error("Verification failed. Profile record was not saved correctly.");
      }

      setMessage({ text: "Welcome to the movie universe! Redirecting...", isError: false });

      setTimeout(() => {
        router.push("/dashboard");
        router.refresh();
      }, 1000);
    } catch (error: any) {
      console.error("Error saving profile:", error);
      setMessage({ text: error?.message || "Failed to save profile. Please try again.", isError: true });
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b071e] flex flex-col justify-center items-center font-black text-white font-heading gap-2">
        <div className="w-8 h-8 border-4 border-[#00BBF9] border-t-transparent rounded-full animate-spin"></div>
        <span className="text-[#00F5D4] tracking-wide animate-pulse">Preparing your universe...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b071e] text-white flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Decorative backdrop glow elements */}
      <div className="absolute top-1/4 left-0 w-[500px] h-[500px] bg-[#9B5DE5]/10 rounded-full blur-[140px] -z-10" />
      <div className="absolute bottom-10 right-0 w-[400px] h-[400px] bg-[#00BBF9]/10 rounded-full blur-[120px] -z-10" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center z-10">
        <div className="flex items-center justify-center gap-2 mb-6">
          <span className="font-storyline text-5xl font-normal text-white tracking-wide">
            Bingelyyy
          </span>
        </div>
        <h2 className="text-3xl font-black text-white font-heading tracking-tight">
          Let's set up your movie universe
        </h2>
        <p className="mt-2 text-sm text-gray-400 font-semibold font-heading">
          Customize your profile and share your preferences with friends.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-xl z-10">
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

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Display Avatar Preview */}
            <div className="flex flex-col items-center space-y-3">
              <span className="text-xs uppercase font-extrabold text-gray-400">Your Avatar</span>
              <div className="relative group">
                <div className="absolute inset-0 bg-[#FEE440] rounded-full blur-md opacity-20 group-hover:opacity-40 transition-opacity" />
                {selectedAvatar ? (
                  <img
                    src={selectedAvatar}
                    alt="Selected avatar"
                    className="relative w-24 h-24 rounded-full border-4 border-[#2A1B5D] shadow-lg object-cover bg-white"
                  />
                ) : (
                  <div className="relative w-24 h-24 rounded-full border-4 border-[#2A1B5D] shadow-lg bg-[#161032] flex items-center justify-center text-gray-400">
                    <User className="w-12 h-12" />
                  </div>
                )}
              </div>
            </div>

            {/* Inputs Grid */}
            <div className="grid sm:grid-cols-2 gap-4">
              {/* Display Name Input */}
              <div>
                <label htmlFor="displayName" className="block text-xs uppercase font-extrabold text-gray-400 mb-2">
                  Display Name
                </label>
                <input
                  id="displayName"
                  type="text"
                  required
                  maxLength={50}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Kanishka Bhatia"
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 text-white placeholder-gray-500 rounded-card focus:outline-none focus:border-[#00F5D4] focus:ring-1 focus:ring-[#00F5D4] text-sm font-semibold shadow-sm transition-colors"
                />
              </div>

              {/* Username Input */}
              <div>
                <label htmlFor="username" className="block text-xs uppercase font-extrabold text-gray-400 mb-2">
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  required
                  maxLength={30}
                  pattern="^[a-zA-Z0-9_.-]+$"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.replace(/[^a-zA-Z0-9_.-]/g, ""))}
                  placeholder="e.g. kanishka_b"
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 text-white placeholder-gray-500 rounded-card focus:outline-none focus:border-[#00F5D4] focus:ring-1 focus:ring-[#00F5D4] text-sm font-semibold shadow-sm transition-colors"
                />
              </div>
            </div>

            {/* Avatar Selection presets */}
            <div>
              <label className="block text-xs uppercase font-extrabold text-gray-400 mb-3">
                Choose an Avatar Preset
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                {AVATAR_SEEDS.map((seed) => {
                  const url = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(seed)}`;
                  const isSelected = selectedAvatar === url;
                  return (
                    <button
                      key={seed}
                      type="button"
                      onClick={() => handleSelectPreset(seed)}
                      className={`relative aspect-square rounded-xl border-2 overflow-hidden bg-white hover:scale-105 hover:shadow-md transition-all flex items-center justify-center p-1 ${
                        isSelected ? "border-[#00BBF9] ring-4 ring-[#00BBF9]/30" : "border-white/10 hover:border-white/20"
                      }`}
                    >
                      <img src={url} alt={seed} className="w-full h-full object-contain" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Seed Avatar generator */}
            <div>
              <label htmlFor="customSeed" className="block text-xs uppercase font-extrabold text-gray-400 mb-2">
                Or enter a custom seed to generate one
              </label>
              <input
                id="customSeed"
                type="text"
                value={customSeed}
                onChange={handleCustomSeedChange}
                placeholder="Type anything (e.g. nickname, favorite show)"
                className="w-full px-4 py-2.5 bg-white/5 border border-white/10 text-white placeholder-gray-500 rounded-card focus:outline-none focus:border-[#00F5D4] focus:ring-1 focus:ring-[#00F5D4] text-xs font-semibold shadow-sm transition-colors"
              />
            </div>

            {/* Genres Selection */}
            <div>
              <label className="block text-xs uppercase font-extrabold text-gray-400 mb-2">
                Select Favorite Genres
              </label>
              <div className="flex flex-wrap gap-2">
                {GENRES.map((genre) => {
                  const isSelected = favoriteGenres.includes(genre);
                  return (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => toggleGenre(genre)}
                      className={`px-4 py-2 rounded-full text-xs font-bold transition-all border ${
                        isSelected
                          ? "bg-[#F15BB5] text-white border-[#F15BB5] shadow-md scale-102"
                          : "bg-[#161032] text-gray-300 border-white/10 hover:bg-white/5 hover:border-white/20"
                      }`}
                    >
                      {genre}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Platforms Selection */}
            <div>
              <label className="block text-xs uppercase font-extrabold text-gray-400 mb-2">
                Select Favorite Platforms
              </label>
              <div className="flex flex-wrap gap-2">
                {PLATFORMS.map((platform) => {
                  const isSelected = favoritePlatforms.includes(platform);
                  return (
                    <button
                      key={platform}
                      type="button"
                      onClick={() => togglePlatform(platform)}
                      className={`px-4 py-2 rounded-full text-xs font-bold transition-all border ${
                        isSelected
                          ? "bg-[#00BBF9] text-white border-[#00BBF9] shadow-md scale-102"
                          : "bg-[#161032] text-gray-300 border-white/10 hover:bg-white/5 hover:border-white/20"
                      }`}
                    >
                      {platform}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action button */}
            <button
              type="submit"
              disabled={saving}
              className="w-full flex justify-center items-center gap-2 py-4 px-4 bg-gradient-to-r from-[#00BBF9] to-[#9B5DE5] hover:scale-102 hover:shadow-[0_0_20px_rgba(0,187,249,0.35)] text-white rounded-card font-black text-sm transition-all duration-300 disabled:opacity-50 select-none cursor-pointer"
            >
              <span>{saving ? "Creating universe..." : "Start Watching"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
