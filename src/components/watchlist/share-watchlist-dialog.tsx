"use client";

import React, { useState } from "react";
import { shareWatchlist } from "@/app/actions/watchlists";
import { Users, X, Send, AlertCircle, Check, Loader2 } from "lucide-react";

interface ShareWatchlistDialogProps {
  watchlistId: string;
  watchlistTitle: string;
}

export default function ShareWatchlistDialog({
  watchlistId,
  watchlistTitle,
}: ShareWatchlistDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const res = await shareWatchlist(watchlistId, email);

    setLoading(false);

    if (res.error) {
      setMessage({ text: res.error, isError: true });
    } else {
      setMessage({ text: `Successfully invited user to "${watchlistTitle}"!`, isError: false });
      setEmail("");
    }
  };

  return (
    <>
      <button
        onClick={() => {
          setIsOpen(true);
          setEmail("");
          setMessage(null);
        }}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-card text-xs font-bold border-2 border-gray-250 bg-white hover:bg-gray-50 text-gray-700 shadow-sm transition-all"
      >
        <Users className="w-4 h-4" />
        Invite Friends
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs" onClick={() => setIsOpen(false)} />

          <div className="bg-white rounded-[24px] border border-gray-200 shadow-xl max-w-md w-full p-6 relative z-10 overflow-hidden animate-scale-in">
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-gray-100 text-gray-500"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-xl font-bold text-gray-900 mb-2 font-heading flex items-center gap-2">
              <span className="w-2.5 h-6 bg-pink rounded-full inline-block"></span>
              Invite Friends
            </h3>
            <p className="text-xs text-gray-500 mb-6">
              Add members to **{watchlistTitle}**. They will be able to add, vote on, and comment on titles in real-time.
            </p>

            {message && (
              <div
                className={`mb-4 p-3 border rounded-xl text-xs font-bold flex items-center gap-2 ${
                  message.isError
                    ? "bg-red-50 border-red-200 text-red-700"
                    : "bg-green-50 border-green-200 text-green-700"
                }`}
              >
                {message.isError ? <AlertCircle className="w-4 h-4 shrink-0" /> : <Check className="w-4 h-4 shrink-0" />}
                <span>{message.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs uppercase font-bold text-gray-500 mb-1.5">
                  Friend's Email Address
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. friend@example.com"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl bg-white text-gray-800 focus:outline-none focus:border-primary-blue text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 mt-6">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold bg-[#00BBF9] text-white hover:bg-opacity-90 transition-all disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  {loading ? "Sending Invite..." : "Invite Friend"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
