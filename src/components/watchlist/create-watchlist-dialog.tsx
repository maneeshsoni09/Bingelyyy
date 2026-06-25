"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { createWatchlist } from "@/app/actions/watchlists";
import { Plus, X, Lock, Globe, Loader2 } from "lucide-react";

interface CreateWatchlistDialogProps {
  trigger?: React.ReactNode;
}

export default function CreateWatchlistDialog({ trigger }: CreateWatchlistDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await createWatchlist({
      title,
      description,
      is_private: isPrivate,
    });

    setLoading(false);

    if (res.error) {
      setError(res.error);
    } else if (res.watchlistId) {
      setIsOpen(false);
      setTitle("");
      setDescription("");
      setIsPrivate(false);
      router.push(`/dashboard/watchlists/${res.watchlistId}`);
    }
  };

  return (
    <>
      {trigger ? (
        <div onClick={() => setIsOpen(true)}>{trigger}</div>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-card text-sm font-bold bg-[#00BBF9] text-white hover:bg-opacity-90 transition-all shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Create Watchlist
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Overlay */}
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => setIsOpen(false)}
          />

          {/* Dialog Content */}
          <div className="bg-white rounded-card border border-gray-200 shadow-xl max-w-md w-full p-6 relative z-10 overflow-hidden animate-scale-in">
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-gray-100 text-gray-500 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-xl font-bold text-gray-900 mb-2 font-heading flex items-center gap-2">
              <span className="w-2.5 h-6 bg-purple rounded-full inline-block"></span>
              Create Watchlist
            </h3>
            <p className="text-xs text-gray-500 mb-6">
              Create a space to collect movies and TV shows and vote on them together.
            </p>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-bold rounded-xl">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs uppercase font-bold text-gray-500 mb-1.5">
                  Watchlist Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Friday Popcorn Nights 🍿"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl bg-white text-gray-800 focus:outline-none focus:border-primary-blue text-sm"
                />
              </div>

              <div>
                <label className="block text-xs uppercase font-bold text-gray-500 mb-1.5">
                  Description (Optional)
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What is this list about?"
                  rows={3}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl bg-white text-gray-800 focus:outline-none focus:border-primary-blue text-sm resize-none"
                />
              </div>

              {/* Privacy toggles */}
              <div className="space-y-2 pt-2">
                <label className="block text-xs uppercase font-bold text-gray-500">
                  Privacy Settings
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setIsPrivate(false)}
                    className={`flex items-center gap-2 p-3 rounded-xl border text-xs font-bold text-left transition-all ${
                      !isPrivate
                        ? "border-primary-blue bg-blue-50/40 text-primary-blue"
                        : "border-gray-200 hover:bg-gray-50 text-gray-750"
                    }`}
                  >
                    <Globe className="w-4 h-4 shrink-0" />
                    <div>
                      <div>Public</div>
                      <div className="text-[10px] text-gray-500 font-normal">Anyone can view</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsPrivate(true)}
                    className={`flex items-center gap-2 p-3 rounded-xl border text-xs font-bold text-left transition-all ${
                      isPrivate
                        ? "border-purple bg-purple-50/40 text-purple"
                        : "border-gray-200 hover:bg-gray-50 text-gray-750"
                    }`}
                  >
                    <Lock className="w-4 h-4 shrink-0" />
                    <div>
                      <div>Private</div>
                      <div className="text-[10px] text-gray-500 font-normal">Only invited members</div>
                    </div>
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 mt-6">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold bg-[#00BBF9] text-white hover:bg-opacity-90 transition-all disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {loading ? "Creating Watchlist..." : "Create Watchlist"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
