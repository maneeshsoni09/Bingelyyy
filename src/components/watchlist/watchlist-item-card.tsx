"use client";

import React, { useState, useEffect } from "react";
import { toggleVote, updateItemStatus, removeWatchItem } from "@/app/actions/items";
import { Star, MessageSquare, Trash2, Clock, Calendar, Heart, ShieldAlert, Award, Loader2 } from "lucide-react";
import CommentSection from "./comment-section";

interface WatchlistItemCardProps {
  item: any;
  currentUserId: string;
}

export default function WatchlistItemCard({
  item,
  currentUserId,
}: WatchlistItemCardProps) {
  const [showComments, setShowComments] = useState(false);
  const [loadingVote, setLoadingVote] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [loadingRemove, setLoadingRemove] = useState(false);

  // Check if current user has voted
  const hasVoted = item.votes.some((v: any) => v.user_id === currentUserId);
  const votesCount = item.votes.length;

  // Optimistic UI state for voting and status
  const [optimisticVoted, setOptimisticVoted] = useState(hasVoted);
  const [optimisticVotesCount, setOptimisticVotesCount] = useState(votesCount);
  const [currentStatus, setCurrentStatus] = useState(item.status);

  // Keep state synchronized with server-side props updates from Realtime
  useEffect(() => {
    setOptimisticVoted(hasVoted);
    setOptimisticVotesCount(votesCount);
  }, [hasVoted, votesCount]);

  useEffect(() => {
    setCurrentStatus(item.status);
  }, [item.status]);

  const handleVote = async () => {
    if (loadingVote) return;

    // Apply Optimistic update immediately
    const nextVoted = !optimisticVoted;
    const nextCount = optimisticVotesCount + (nextVoted ? 1 : -1);

    setOptimisticVoted(nextVoted);
    setOptimisticVotesCount(nextCount);
    setLoadingVote(true);

    const res = await toggleVote(item.id);
    setLoadingVote(false);

    if (res.error) {
      // Revert to original prop state if call fails
      setOptimisticVoted(hasVoted);
      setOptimisticVotesCount(votesCount);
      alert(res.error);
    }
  };

  const handleStatusChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (loadingStatus) return;
    const nextStatus = e.target.value as any;
    setCurrentStatus(nextStatus);
    setLoadingStatus(true);
    const res = await updateItemStatus(item.id, nextStatus);
    setLoadingStatus(false);
    if (res?.error) {
      setCurrentStatus(item.status);
      alert(res.error);
    }
  };

  const handleRemove = async () => {
    if (confirm(`Remove "${item.title}" from watchlist?`)) {
      setLoadingRemove(true);
      const res = await removeWatchItem(item.id);
      setLoadingRemove(false);
      if (res?.error) {
        alert(res.error);
      }
    }
  };

  // Get status color coding
  const getStatusStyle = (status: string) => {
    switch (status) {
      case "TO_WATCH":
        return "bg-[#00BBF9]/15 text-[#00BBF9] border-[#00BBF9]/20";
      case "WATCHING":
        return "bg-[#9B5DE5]/15 text-[#9B5DE5] border-[#9B5DE5]/20";
      case "WATCHED":
        return "bg-[#00F5D4]/15 text-[#00F5D4] border-[#00F5D4]/20";
      default:
        return "bg-white/5 text-gray-400 border-white/10";
    }
  };

  const getPosterUrl = (poster: string | null) => {
    if (!poster) return null;
    if (poster.startsWith("http://") || poster.startsWith("https://")) {
      return poster;
    }
    return `https://image.tmdb.org/t/p/w500${poster}`;
  };

  return (
    <div className="bg-[#2A1B5D]/40 backdrop-blur-sm rounded-[24px] border border-white/10 shadow-lg overflow-hidden hover:shadow-2xl hover:border-[#00F5D4]/20 transition-all duration-300 flex flex-col justify-between text-white group">
      {/* Upper Content */}
      <div className="p-5 flex gap-4 items-start">
        {/* Poster */}
        <div className="w-20 sm:w-24 aspect-[2/3] bg-gray-950 rounded-xl overflow-hidden shrink-0 shadow-sm relative">
          {item.poster ? (
            <img
              src={getPosterUrl(item.poster) || undefined}
              alt={item.title}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-500 font-extrabold text-[10px] uppercase">
              No Poster
            </div>
          )}

          {/* Quick type badge */}
          <span className="absolute top-1.5 left-1.5 bg-black/60 backdrop-blur-xs px-1.5 py-0.5 rounded text-[8px] font-black tracking-widest text-white uppercase border border-white/5">
            {item.type}
          </span>
        </div>

        {/* Details */}
        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <h4 className="font-heading font-black text-sm sm:text-base text-white leading-snug truncate group-hover:text-[#00F5D4] transition-colors">
              {item.title}
            </h4>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] font-bold text-gray-400 uppercase mt-0.5">
              {item.genres && (
                <span className="truncate max-w-[120px]" title={item.genres}>
                  {item.genres}
                </span>
              )}
              {item.runtime && (
                <span className="flex items-center gap-0.5 shrink-0 border-l border-white/10 pl-2">
                  <Clock className="w-3.5 h-3.5" />
                  {item.runtime.includes("min") ? item.runtime : `${item.runtime}m`}
                </span>
              )}
            </div>
          </div>

          <p className="text-xs text-gray-300 line-clamp-3 leading-relaxed font-medium">
            {item.overview || "No overview available."}
          </p>

          <div className="flex items-center gap-1.5 text-[10px] font-bold text-gray-400 border-t border-white/5 pt-2">
            <span>Added by</span>
            <img
              src={item.user.image || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(item.user.name || "user")}`}
              alt={item.user.name || "User"}
              className="w-4 h-4 rounded-full object-cover bg-white"
            />
            <span className="text-gray-300 truncate max-w-[100px]">{item.user.name}</span>
          </div>
        </div>
      </div>

      {/* Footer Controls */}
      <div className="px-5 py-4 border-t border-white/5 bg-[#2A1B5D]/60 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {/* Vote Button */}
          <button
            onClick={handleVote}
            disabled={loadingVote}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black shadow-sm transition-all hover:scale-103 cursor-pointer border disabled:opacity-50 disabled:pointer-events-none ${
              optimisticVoted
                ? "bg-[#F15BB5] text-white border-transparent shadow-[0_0_10px_rgba(241,91,181,0.3)]"
                : "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10"
            }`}
          >
            {loadingVote ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Heart className={`w-3.5 h-3.5 ${optimisticVoted ? "fill-white" : ""}`} />
            )}
            <span>{optimisticVotesCount}</span>
          </button>

          {/* Comment Trigger */}
          <button
            onClick={() => setShowComments(!showComments)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black border shadow-sm transition-all cursor-pointer ${
              showComments
                ? "bg-[#00F5D4] border-transparent text-gray-950 shadow-[0_0_10px_rgba(0,245,212,0.3)]"
                : "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{item.comments.length}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Status Dropdown */}
          <div className="relative flex items-center">
            {loadingStatus && (
              <Loader2 className="w-3 h-3 text-white animate-spin absolute right-2.5 pointer-events-none" />
            )}
            <select
              value={currentStatus}
              onChange={handleStatusChange}
              disabled={loadingStatus}
              className={`text-xs font-extrabold pl-3 ${
                loadingStatus ? "pr-8" : "pr-6"
              } py-1.5 rounded-full border shadow-sm outline-none cursor-pointer appearance-none transition-colors bg-[#0b071e] ${getStatusStyle(
                currentStatus
              )}`}
            >
              <option value="TO_WATCH">🍿 To Watch</option>
              <option value="WATCHING">👀 Watching</option>
              <option value="WATCHED">✅ Watched</option>
            </select>
          </div>

          {/* Trash Remove */}
          <button
            onClick={handleRemove}
            disabled={loadingRemove}
            className="p-2 bg-white/5 text-red-400 hover:text-red-300 hover:bg-red-500/10 border border-white/10 rounded-full transition-colors shadow-sm cursor-pointer"
            title="Remove from watchlist"
          >
            {loadingRemove ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Threaded Comments Expanded Panel */}
      {showComments && (
        <div className="border-t border-white/5 p-5 bg-[#2A1B5D]/20">
          <CommentSection watchItemId={item.id} comments={item.comments} currentUserId={currentUserId} />
        </div>
      )}
    </div>
  );
}
