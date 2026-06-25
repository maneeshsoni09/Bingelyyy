"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { updateUserProfile } from "@/app/actions/profile";
import { User, Sparkles, Upload, AlertCircle, Check } from "lucide-react";

interface EditProfileFormProps {
  profile: {
    id: string;
    name: string | null;
    username: string | null;
    email: string | null;
    avatar_url: string | null;
  };
}

export default function EditProfileForm({ profile }: EditProfileFormProps) {
  const router = useRouter();
  const supabase = createClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(profile.name || "");
  const [username, setUsername] = useState(profile.username || "");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || "");
  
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
        setMessage({ text: "Profile picture uploaded successfully! Click save to apply changes.", isError: false });
      }
    } catch (err: any) {
      console.error("Upload error:", err);
      setMessage({ text: err.message || "Failed to upload image. Please try again.", isError: true });
    } finally {
      setUploading(false);
    }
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
      const res = await updateUserProfile({
        name: name.trim(),
        username: username.trim().toLowerCase(),
        avatar_url: avatarUrl,
      });

      if (res.error) {
        setMessage({ text: res.error, isError: true });
      } else {
        setMessage({ text: "Profile updated successfully!", isError: false });
        router.refresh();
      }
    } catch (err: any) {
      setMessage({ text: "An unexpected error occurred. Please try again.", isError: true });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-[#2A1B5D]/40 backdrop-blur-sm p-6 sm:p-8 rounded-[32px] border border-white/10 shadow-xl space-y-6">
      <h3 className="text-base font-bold text-white font-heading border-b border-white/5 pb-3 flex items-center gap-2">
        <User className="w-4 h-4 text-[#00BBF9]" />
        Edit Profile Details
      </h3>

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

      <form onSubmit={handleSave} className="space-y-6">
        {/* Avatar Upload Section */}
        <div className="flex flex-col sm:flex-row gap-6 items-center">
          <div className="relative group">
            <img
              src={avatarUrl || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(profile.name || "user")}`}
              alt={name || "user"}
              className="w-24 h-24 rounded-full border-4 border-[#FEE440]/25 object-cover bg-white"
            />
            {uploading && (
              <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-[#00BBF9] border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
          </div>

          <div className="space-y-2 text-center sm:text-left">
            <span className="text-[10px] uppercase font-extrabold text-gray-400 block mb-0.5">Profile Picture</span>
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
              className="inline-flex items-center gap-2 px-4 py-2 border border-white/10 hover:border-white/20 bg-white/5 text-xs font-bold text-white rounded-xl hover:bg-white/10 transition-colors select-none cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Photo
            </button>
            <p className="text-[10px] text-gray-500 font-semibold font-heading">
              JPG, PNG or GIF. Max 5MB.
            </p>
          </div>
        </div>

        {/* Inputs */}
        <div className="grid sm:grid-cols-2 gap-4">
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
              className="w-full px-4 py-3 bg-white/5 border border-white/10 text-white placeholder-gray-500 rounded-card focus:outline-none focus:border-[#00F5D4] focus:ring-1 focus:ring-[#00F5D4] text-sm font-semibold shadow-sm transition-colors"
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
              className="w-full px-4 py-3 bg-white/5 border border-white/10 text-white placeholder-gray-500 rounded-card focus:outline-none focus:border-[#00F5D4] focus:ring-1 focus:ring-[#00F5D4] text-sm font-semibold shadow-sm transition-colors"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving || uploading}
          className="w-full flex justify-center items-center gap-2 py-4 px-4 bg-gradient-to-r from-[#00BBF9] to-[#9B5DE5] hover:scale-102 hover:shadow-[0_0_20px_rgba(0,187,249,0.35)] text-white rounded-card font-black text-sm transition-all duration-300 disabled:opacity-50 select-none cursor-pointer"
        >
          <span>{saving ? "Saving Changes..." : "Save Changes"}</span>
        </button>
      </form>
    </div>
  );
}
