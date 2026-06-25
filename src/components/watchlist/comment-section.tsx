"use client";

import React, { useState } from "react";
import { addComment, deleteComment } from "@/app/actions/comments";
import { MessageSquare, Send, Calendar, Trash2, Loader2 } from "lucide-react";
import EmptyState from "@/components/shared/empty-state";

interface CommentSectionProps {
  watchItemId: string;
  comments: any[];
  currentUserId: string;
}

// Formats relative time
function formatRelativeTime(date: Date | string) {
  const parsedDate = typeof date === "string" ? new Date(date) : date;
  const now = new Date();
  const diffInMs = now.getTime() - parsedDate.getTime();
  const diffInSecs = Math.floor(diffInMs / 1000);
  const diffInMins = Math.floor(diffInSecs / 60);
  const diffInHours = Math.floor(diffInMins / 60);
  const diffInDays = Math.floor(diffInHours / 24);

  if (diffInSecs < 60) return "just now";
  if (diffInMins < 60) return `${diffInMins}m ago`;
  if (diffInHours < 24) return `${diffInHours}h ago`;
  return `${diffInDays}d ago`;
}

export default function CommentSection({
  watchItemId,
  comments = [],
  currentUserId,
}: CommentSectionProps) {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setError("");
    setLoading(true);

    const res = await addComment(watchItemId, content.trim());

    setLoading(false);

    if (res.error) {
      setError(res.error);
    } else {
      setContent("");
    }
  };

  const handleDelete = async (commentId: string) => {
    if (confirm("Are you sure you want to delete this comment?")) {
      setError("");
      setDeletingId(commentId);
      const res = await deleteComment(commentId);
      setDeletingId(null);
      if (res.error) {
        setError(res.error);
      }
    }
  };

  return (
    <div className="space-y-4">
      <h4 className="text-sm uppercase font-extrabold text-gray-400 tracking-wider flex items-center gap-1.5 font-heading">
        <MessageSquare className="w-4 h-4 text-[#00F5D4]" />
        Discussion ({comments.length})
      </h4>

      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold rounded-xl">
          {error}
        </div>
      )}

      {/* Comment input form */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Share your thoughts on this title..."
          disabled={loading}
          className="flex-1 px-4 py-2 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-500 focus:outline-none focus:border-[#00F5D4] focus:ring-1 focus:ring-[#00F5D4] text-xs transition-colors"
        />
        <button
          type="submit"
          disabled={loading || !content.trim()}
          className="px-3 bg-[#00BBF9] hover:bg-[#00a6e0] disabled:opacity-50 text-white rounded-xl flex items-center justify-center transition-all shadow-sm cursor-pointer min-w-[40px]"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
        </button>
      </form>

      {/* List comments */}
      <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
        {comments.length === 0 ? (
          <EmptyState
            type="comments"
            title="No discussion yet"
            description="Discuss this movie here. Ask what others think!"
          />
        ) : (
          comments.map((comment) => {
            const isAuthor = comment.user_id === currentUserId;

            return (
              <div key={comment.id} className="flex gap-2.5 p-3 bg-[#2A1B5D]/30 border border-white/5 rounded-xl relative group">
                <img
                  src={comment.user.image || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(comment.user.name || "user")}`}
                  alt={comment.user.name || "User"}
                  className="w-7 h-7 rounded-full object-cover mt-0.5"
                />
                <div className="min-w-0 flex-1 space-y-1 pr-6">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="font-extrabold text-white truncate">
                      {comment.user.name}
                    </span>
                    <span className="text-gray-500 font-bold uppercase">
                      {formatRelativeTime(comment.created_at)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-350 leading-normal break-words font-medium">
                    {comment.content}
                  </p>
                </div>

                {isAuthor && (
                  <button
                    onClick={() => handleDelete(comment.id)}
                    disabled={deletingId === comment.id}
                    className="absolute right-2 top-2 p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-full transition-all opacity-0 group-hover:opacity-100 disabled:opacity-50 cursor-pointer"
                    title="Delete comment"
                  >
                    {deletingId === comment.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
