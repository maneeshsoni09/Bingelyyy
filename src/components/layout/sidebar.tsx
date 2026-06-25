"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import {
  Home,
  Film,
  Bell,
  Settings,
  User,
  LogOut,
  Sparkles,
  Menu,
  X,
} from "lucide-react";

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  
  const [profile, setProfile] = useState<any>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: profileData } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();

        setProfile(profileData);
      }
    };
    fetchProfile();
  }, [supabase]);

  const navigation = [
    { name: "Home", href: "/dashboard", icon: Home, color: "hover:text-[#00BBF9] hover:bg-white/5" },
    { name: "Watchlists", href: "/dashboard/watchlists", icon: Film, color: "hover:text-[#9B5DE5] hover:bg-white/5" },
    { name: "Notifications", href: "/dashboard/notifications", icon: Bell, color: "hover:text-[#F15BB5] hover:bg-white/5" },
    { name: "Settings", href: "/dashboard/settings", icon: Settings, color: "hover:text-[#00F5D4] hover:bg-white/5" },
  ];

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#0b071e] border-r border-white/5 px-4 py-6">
      {/* Logo */}
      <Link href="/" className="flex flex-col gap-1 px-2 mb-8 group select-none">
        <span className="font-storyline text-3xl font-normal tracking-wide text-white group-hover:text-[#00F5D4] transition-colors duration-200">
          Bingelyyy
        </span>
        <span className="text-[9px] text-[#00BBF9] block font-extrabold tracking-widest uppercase">
          Let's Watch Together
        </span>
      </Link>
      
      {/* Navigation */}
      <nav className="space-y-1.5 flex-1">
        {navigation.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={() => setIsOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-card text-sm font-semibold transition-all duration-200 border ${
                isActive
                  ? "bg-[#2A1B5D] text-white border-[#00F5D4]/30 shadow-[0_0_15px_rgba(0,245,212,0.15)]"
                  : `text-gray-400 border-transparent hover:text-white ${item.color}`
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* User Info / Sign Out */}
      <div className="mt-auto border-t border-white/10 pt-4">
        {profile && (
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-card bg-[#2A1B5D]/40 border border-white/5 mb-4">
            <img
              src={
                profile.avatar_url ||
                `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(
                  profile.name || "user"
                )}`
              }
              alt={profile.name || "User"}
              className="w-10 h-10 rounded-full border border-white/10 object-cover bg-white"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white truncate">
                {profile.name}
              </p>
              <p className="text-xs text-gray-400 truncate">{profile.email}</p>
            </div>
          </div>
        )}
        <button
          onClick={handleSignOut}
          className="flex w-full items-center gap-3 px-4 py-3 rounded-card text-sm font-semibold text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all duration-200"
        >
          <LogOut className="w-5 h-5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 fixed inset-y-0 left-0 z-20">
        <SidebarContent />
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 border-b border-white/5 bg-[#0b071e] sticky top-0 z-25">
        <Link href="/" className="flex items-center group">
          <span className="font-storyline text-2xl font-normal text-white">
            Bingelyyy
          </span>
        </Link>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-1.5 rounded-xl text-gray-350 hover:bg-white/5"
        >
          {isOpen ? <X className="w-6 h-6 text-white" /> : <Menu className="w-6 h-6 text-white" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="md:hidden fixed inset-0 z-30 flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsOpen(false)} />
          <div className="relative flex flex-col w-full max-w-xs h-full bg-[#0b071e] shadow-xl animate-slide-in">
            <SidebarContent />
          </div>
        </div>
      )}
    </>
  );
}
