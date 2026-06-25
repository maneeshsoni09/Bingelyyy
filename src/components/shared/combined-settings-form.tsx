"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { updateUserSettings } from "@/app/actions/profile";
import { 
  User, 
  Sparkles, 
  Upload, 
  AlertCircle, 
  Check, 
  Bell, 
  Heart, 
  Eye, 
  Sliders, 
  Info,
  Loader2
} from "lucide-react";

interface CombinedSettingsFormProps {
  profile: {
    id: string;
    name: string | null;
    username: string | null;
    email: string | null;
    avatar_url: string | null;
    favorite_genres: string[] | null;
    favorite_platforms: string[] | null;
    email_notifications: boolean | null;
    activity_notifications: boolean | null;
    invite_preference: string | null;
    share_watchlists_publicly: boolean | null;
  };
}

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

export default function CombinedSettingsForm({ profile }: CombinedSettingsFormProps) {
  const router = useRouter();
  const supabase = createClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Account Settings state
  const [name, setName] = useState(profile.name || "");
  const [username, setUsername] = useState(profile.username || "");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || "");
  const [customSeed, setCustomSeed] = useState("");

  // Notification settings state
  const [emailNotifications, setEmailNotifications] = useState(
    profile.email_notifications !== false
  );
  const [activityNotifications, setActivityNotifications] = useState(
    profile.activity_notifications !== false
  );

  // Preferences state
  const [favoriteGenres, setFavoriteGenres] = useState<string[]>(
    profile.favorite_genres || []
  );
  const [favoritePlatforms, setFavoritePlatforms] = useState<string[]>(
    profile.favorite_platforms || []
  );

  // Privacy settings state
  const [shareWatchlistsPublicly, setShareWatchlistsPublicly] = useState(
    profile.share_watchlists_publicly !== false
  );
  const [invitePreference, setInvitePreference] = useState(
    profile.invite_preference || "anyone"
  );

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const fileExt = file.name.split(".").pop();
    const filePath = `public/${profile.id}/avatar_${Date.now()}.${fileExt}`;

    setUploading(true);
    setMessage(null);

    try {
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, {
          upsert: true,
          cacheControl: "3600",
        });

      if (uploadError) {
        throw uploadError;
      }

      const { data } = supabase.storage.from("avatars").getPublicUrl(filePath);
      if (data?.publicUrl) {
        setAvatarUrl(data.publicUrl);
        setMessage({ text: "Profile picture uploaded successfully! Remember to save changes.", isError: false });
      }
    } catch (err: any) {
      console.error("Upload error:", err);
      setMessage({ text: err.message || "Failed to upload image. Please try again.", isError: true });
    } finally {
      setUploading(false);
    }
  };

  const handleSelectPreset = (seed: string) => {
    setAvatarUrl(`https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(seed)}`);
    setCustomSeed("");
  };

  const handleCustomSeedChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const seed = e.target.value;
    setCustomSeed(seed);
    if (seed.trim()) {
      setAvatarUrl(`https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(seed.trim())}`);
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setMessage({ text: "Display Name is required.", isError: true });
      return;
    }
    if (!username.trim()) {
      setMessage({ text: "Username is required.", isError: true });
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      const res = await updateUserSettings({
        name: name.trim(),
        username: username.trim().toLowerCase(),
        avatar_url: avatarUrl,
        favorite_genres: favoriteGenres,
        favorite_platforms: favoritePlatforms,
        email_notifications: emailNotifications,
        activity_notifications: activityNotifications,
        invite_preference: invitePreference as any,
        share_watchlists_publicly: shareWatchlistsPublicly,
      });

      if (res.error) {
        setMessage({ text: res.error, isError: true });
      } else {
        setMessage({ text: "Settings updated successfully!", isError: false });
        router.refresh();
      }
    } catch (err: any) {
      setMessage({ text: "An unexpected error occurred. Please try again.", isError: true });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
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

      <form onSubmit={handleSave} className="space-y-8">
        {/* 1. Account details card */}
        <div className="bg-[#2A1B5D]/40 backdrop-blur-sm p-6 sm:p-8 rounded-[32px] border border-white/10 shadow-xl space-y-6">
          <h3 className="text-base font-bold text-white font-heading border-b border-white/5 pb-3 flex items-center gap-2">
            <User className="w-4 h-4 text-[#00BBF9]" />
            Account settings
          </h3>

          <div className="flex flex-col sm:flex-row gap-6 items-center">
            <div className="relative group shrink-0">
              <img
                src={avatarUrl || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(profile.name || "user")}`}
                alt={name || "user"}
                className="w-24 h-24 rounded-full border-4 border-[#00BBF9]/25 object-cover bg-white"
              />
              {uploading && (
                <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center">
                  <Loader2 className="w-6 h-6 text-[#00BBF9] animate-spin" />
                </div>
              )}
            </div>

            <div className="space-y-3 text-center sm:text-left">
              <span className="text-[10px] uppercase font-extrabold text-gray-400 block">Profile Image</span>
              <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleAvatarUpload}
                  accept="image/*"
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading || saving}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-3.5 py-2 border border-white/10 hover:border-white/20 bg-white/5 text-[11px] font-bold text-white rounded-xl hover:bg-white/10 transition-colors select-none cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload custom photo
                </button>
              </div>
              <p className="text-[10px] text-gray-500 font-semibold font-heading">
                JPG, PNG or GIF. Max 5MB.
              </p>
            </div>
          </div>

          {/* Preset avatar grid */}
          <div className="space-y-2">
            <label className="block text-[10px] uppercase font-extrabold text-gray-400">
              Or Choose a Preset Avatar
            </label>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {AVATAR_SEEDS.map((seed) => {
                const url = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(seed)}`;
                const isSelected = avatarUrl === url;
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

          <div className="space-y-2">
            <label htmlFor="customSeed" className="block text-[10px] uppercase font-extrabold text-gray-400">
              Or type a custom keyword to generate an avatar
            </label>
            <input
              id="customSeed"
              type="text"
              value={customSeed}
              onChange={handleCustomSeedChange}
              placeholder="e.g. nickname, movie lover"
              className="w-full px-4 py-2.5 bg-white/5 border border-white/10 text-white placeholder-gray-500 rounded-card focus:outline-none focus:border-[#00F5D4] text-xs font-semibold shadow-sm transition-colors"
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="displayName" className="block text-xs uppercase font-extrabold text-gray-400 mb-2">
                Display Name
              </label>
              <input
                id="displayName"
                type="text"
                required
                maxLength={50}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 text-white placeholder-gray-500 rounded-card focus:outline-none focus:border-[#00F5D4] text-sm font-semibold shadow-sm transition-colors"
              />
            </div>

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
                className="w-full px-4 py-3 bg-white/5 border border-white/10 text-white placeholder-gray-500 rounded-card focus:outline-none focus:border-[#00F5D4] text-sm font-semibold shadow-sm transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs uppercase font-extrabold text-gray-400 mb-2 flex items-center gap-1.5">
                Email Address
                <span className="text-[9px] lowercase font-bold px-1.5 py-0.5 bg-white/10 border border-white/10 rounded-full text-gray-400">Locked</span>
              </label>
              <input
                type="email"
                disabled
                value={profile.email || ""}
                className="w-full px-4 py-3 bg-white/5 border border-white/5 text-gray-400 rounded-card cursor-not-allowed text-sm font-semibold shadow-sm"
              />
            </div>
          </div>
        </div>

        {/* 2. Notification Preferences card */}
        <div className="bg-[#2A1B5D]/40 backdrop-blur-sm p-6 sm:p-8 rounded-[32px] border border-white/10 shadow-xl space-y-6">
          <h3 className="text-base font-bold text-white font-heading border-b border-white/5 pb-3 flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#F15BB5]" />
            Notifications
          </h3>

          <div className="space-y-4">
            {/* Email notification switch */}
            <div className="flex justify-between items-center py-2">
              <div className="space-y-1 text-left">
                <span className="font-bold text-white text-sm">Email Notifications</span>
                <p className="text-gray-450 text-xs">Receive updates on watchlist activity, votes, and comments via email.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={emailNotifications}
                  onChange={(e) => setEmailNotifications(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#00BBF9]"></div>
              </label>
            </div>

            {/* In-app activity notification switch */}
            <div className="flex justify-between items-center py-2 border-t border-white/5">
              <div className="space-y-1 text-left">
                <span className="font-bold text-white text-sm">Activity Alerts</span>
                <p className="text-gray-450 text-xs">Display updates inside the app's notification center in real-time.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={activityNotifications}
                  onChange={(e) => setActivityNotifications(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#F15BB5]"></div>
              </label>
            </div>
          </div>
        </div>

        {/* 3. Preferences Genres / Platforms card */}
        <div className="bg-[#2A1B5D]/40 backdrop-blur-sm p-6 sm:p-8 rounded-[32px] border border-white/10 shadow-xl space-y-6">
          <h3 className="text-base font-bold text-white font-heading border-b border-white/5 pb-3 flex items-center gap-2">
            <Heart className="w-4 h-4 text-[#9B5DE5]" />
            Preferences
          </h3>

          {/* Genres selection */}
          <div className="space-y-3">
            <label className="block text-xs uppercase font-extrabold text-gray-400">
              Favorite Genres
            </label>
            <div className="flex flex-wrap gap-2">
              {GENRES.map((genre) => {
                const isSelected = favoriteGenres.includes(genre);
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => toggleGenre(genre)}
                    className={`px-4 py-2 rounded-full text-xs font-bold transition-all border cursor-pointer ${
                      isSelected
                        ? "bg-[#F15BB5] text-white border-[#F15BB5] shadow-md scale-102"
                        : "bg-[#161032]/40 text-gray-300 border-white/10 hover:bg-white/5 hover:border-white/20"
                    }`}
                  >
                    {genre}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Platforms selection */}
          <div className="space-y-3 pt-2">
            <label className="block text-xs uppercase font-extrabold text-gray-400">
              Favorite Platforms
            </label>
            <div className="flex flex-wrap gap-2">
              {PLATFORMS.map((platform) => {
                const isSelected = favoritePlatforms.includes(platform);
                return (
                  <button
                    key={platform}
                    type="button"
                    onClick={() => togglePlatform(platform)}
                    className={`px-4 py-2 rounded-full text-xs font-bold transition-all border cursor-pointer ${
                      isSelected
                        ? "bg-[#00BBF9] text-white border-[#00BBF9] shadow-md scale-102"
                        : "bg-[#161032]/40 text-gray-300 border-white/10 hover:bg-white/5 hover:border-white/20"
                    }`}
                  >
                    {platform}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 4. Privacy card */}
        <div className="bg-[#2A1B5D]/40 backdrop-blur-sm p-6 sm:p-8 rounded-[32px] border border-white/10 shadow-xl space-y-6">
          <h3 className="text-base font-bold text-white font-heading border-b border-white/5 pb-3 flex items-center gap-2">
            <Eye className="w-4 h-4 text-[#00F5D4]" />
            Privacy & Invites
          </h3>

          <div className="space-y-6">
            {/* Show shared watchlists on profile */}
            <div className="flex justify-between items-center py-2">
              <div className="space-y-1 text-left">
                <span className="font-bold text-white text-sm">Shared Watchlists Visibility</span>
                <p className="text-gray-450 text-xs">Allow other users to see watchlists you have joined on your public page.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={shareWatchlistsPublicly}
                  onChange={(e) => setShareWatchlistsPublicly(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#00F5D4]"></div>
              </label>
            </div>

            {/* Who can invite you select */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center py-4 border-t border-white/5 gap-3">
              <div className="space-y-1 text-left">
                <span className="font-bold text-white text-sm">Who can invite you</span>
                <p className="text-gray-450 text-xs">Choose who is allowed to invite you to new collaborative watchlists.</p>
              </div>
              <select
                value={invitePreference}
                onChange={(e) => setInvitePreference(e.target.value)}
                className="px-4 py-2 text-xs font-bold rounded-xl border border-white/15 outline-none bg-[#0b071e] text-white cursor-pointer select-none"
              >
                <option value="anyone">Anyone on Bingelyyy</option>
                <option value="members">Only members of my lists</option>
                <option value="none">Nobody</option>
              </select>
            </div>
          </div>
        </div>

        {/* Submit Save Button */}
        <button
          type="submit"
          disabled={saving || uploading}
          className="w-full flex justify-center items-center gap-2 py-4 px-4 bg-gradient-to-r from-[#00BBF9] to-[#9B5DE5] hover:scale-102 hover:shadow-[0_0_20px_rgba(0,187,249,0.35)] text-white rounded-card font-black text-sm transition-all duration-300 disabled:opacity-50 select-none cursor-pointer"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-white" />
              <span>Saving Preferences...</span>
            </>
          ) : (
            <span>Save Preferences</span>
          )}
        </button>
      </form>
    </div>
  );
}
