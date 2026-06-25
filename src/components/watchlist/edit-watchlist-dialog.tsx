"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { updateWatchlist, deleteWatchlist } from "@/app/actions/watchlists";
import { Settings, X, Lock, Globe, Loader2, Trash2, AlertTriangle, ArrowLeft } from "lucide-react";

interface EditWatchlistDialogProps {
  watchlist: {
    id: string;
    title: string;
    description: string;
    is_private: boolean;
  };
}

export default function EditWatchlistDialog({ watchlist }: EditWatchlistDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState(watchlist.title);
  const [description, setDescription] = useState(watchlist.description || "");
  const [isPrivate, setIsPrivate] = useState(watchlist.is_private);
  
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [error, setError] = useState("");
  
  const router = useRouter();

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await updateWatchlist(watchlist.id, {
      title,
      description,
      is_private: isPrivate,
    });

    setLoading(false);

    if (res.error) {
      setError(res.error);
    } else {
      setIsOpen(false);
    }
  };

  const handleDelete = async () => {
    setError("");
    setDeleting(true);

    const res = await deleteWatchlist(watchlist.id);

    setDeleting(false);

    if (res.error) {
      setError(res.error);
      setShowDeleteConfirm(false);
    } else {
      setIsOpen(false);
      router.push("/dashboard");
    }
  };

  return (
    <>
      <button
        onClick={() => {
          setTitle(watchlist.title);
          setDescription(watchlist.description || "");
          setIsPrivate(watchlist.is_private);
          setError("");
          setShowDeleteConfirm(false);
          setIsOpen(true);
        }}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-card text-xs font-bold border-2 border-gray-250 bg-white hover:bg-gray-50 text-gray-700 shadow-sm transition-all cursor-pointer"
      >
        <Settings className="w-4 h-4" />
        Edit Settings
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Overlay */}
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => !loading && !deleting && setIsOpen(false)}
          />

          {/* Dialog Content */}
          <div className="bg-white rounded-card border border-gray-200 shadow-xl max-w-md w-full p-6 relative z-10 overflow-hidden animate-scale-in text-gray-900">
            <button
              onClick={() => setIsOpen(false)}
              disabled={loading || deleting}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-gray-100 text-gray-500 transition-colors disabled:opacity-50"
            >
              <X className="w-4 h-4" />
            </button>

            {!showDeleteConfirm ? (
              <>
                <h3 className="text-xl font-bold text-gray-900 mb-2 font-heading flex items-center gap-2">
                  <span className="w-2.5 h-6 bg-purple rounded-full inline-block"></span>
                  Watchlist Settings
                </h3>
                <p className="text-xs text-gray-500 mb-6">
                  Update your watchlist details or delete this watchlist.
                </p>

                {error && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-bold rounded-xl">
                    {error}
                  </div>
                )}

                <form onSubmit={handleUpdate} className="space-y-4">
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
                        className={`flex items-center gap-2 p-3 rounded-xl border text-xs font-bold text-left transition-all cursor-pointer ${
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
                        className={`flex items-center gap-2 p-3 rounded-xl border text-xs font-bold text-left transition-all cursor-pointer ${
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

                  {/* Action Buttons */}
                  <div className="flex flex-col sm:flex-row justify-between gap-3 pt-6 border-t border-gray-100 mt-6">
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(true)}
                      className="px-4 py-2.5 rounded-xl text-sm font-bold border border-red-200 text-red-650 hover:bg-red-50 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete List
                    </button>

                    <div className="flex gap-3 justify-end">
                      <button
                        type="button"
                        onClick={() => setIsOpen(false)}
                        className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="px-5 py-2.5 rounded-xl text-sm font-bold bg-[#00BBF9] text-white hover:bg-opacity-90 transition-all disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        {loading ? "Saving..." : "Save Changes"}
                      </button>
                    </div>
                  </div>
                </form>
              </>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-3 text-red-650 mb-2">
                  <div className="p-2 bg-red-50 rounded-full">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold font-heading">
                    Delete Watchlist?
                  </h3>
                </div>

                <p className="text-sm text-gray-600 leading-relaxed">
                  Are you sure you want to delete <strong className="text-gray-900">"{watchlist.title}"</strong>? 
                  This action is permanent and will delete all titles, comments, members, activity history, and votes.
                </p>

                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-bold rounded-xl">
                    {error}
                  </div>
                )}

                <div className="flex gap-3 justify-end pt-4 border-t border-gray-100 mt-6">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setShowDeleteConfirm(false)}
                    className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDelete}
                    className="px-5 py-2.5 rounded-xl text-sm font-bold bg-red-600 text-white hover:bg-red-700 transition-all disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {deleting ? "Deleting..." : "Permanently Delete"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
