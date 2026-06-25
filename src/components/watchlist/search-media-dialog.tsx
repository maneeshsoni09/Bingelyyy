"use client";

import React, { useState, useEffect } from "react";
import { addWatchItem } from "@/app/actions/items";
import { Search, Plus, X, Star, Calendar, Film, Check, AlertCircle, Loader2 } from "lucide-react";

interface SearchMediaDialogProps {
  watchlistId: string;
}

export default function SearchMediaDialog({ watchlistId }: SearchMediaDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  // Debounced search with AbortController to prevent race conditions and stale responses
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();

    const delayDebounce = setTimeout(async () => {
      setSearching(true);
      setMessage(null);
      try {
        const res = await fetch(`/api/omdb/search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          setResults(data);
        } else {
          setResults([]);
        }
      } catch (err: any) {
        if (err.name !== "AbortError") {
          console.error(err);
          setResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    }, 400);

    return () => {
      clearTimeout(delayDebounce);
      controller.abort();
    };
  }, [query]);

  const handleAdd = async (imdbId: string, type: "MOVIE" | "TV") => {
    setAddingId(imdbId);
    setMessage(null);

    const res = await addWatchItem(watchlistId, imdbId, type);

    setAddingId(null);
    if (res.error) {
      setMessage({ text: res.error, isError: true });
    } else {
      setMessage({ text: "Added to Watchlist successfully!", isError: false });
      setTimeout(() => setMessage(null), 2500);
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
    <>
      <button
        onClick={() => {
          setIsOpen(true);
          setQuery("");
          setResults([]);
          setMessage(null);
        }}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-card text-xs font-bold bg-[#00BBF9] text-white hover:bg-opacity-90 shadow-sm hover:scale-102 transition-all cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        Pick Something New
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs" onClick={() => setIsOpen(false)} />

          <div className="bg-white rounded-[24px] border border-gray-200 shadow-xl max-w-xl w-full p-6 relative z-10 overflow-hidden flex flex-col h-[80vh] animate-scale-in text-gray-900">
            {/* Header */}
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900 font-heading flex items-center gap-2">
                <span className="w-2.5 h-6 bg-[#00F5D4] rounded-full inline-block"></span>
                What do you want to watch?
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-full hover:bg-gray-150 text-gray-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Message alert */}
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

            {/* Search Input */}
            <div className="relative mb-4">
              <Search className="w-5 h-5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                placeholder="Search for a movie or show..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl bg-white text-gray-800 focus:outline-none focus:border-primary-blue text-sm shadow-inner"
              />
            </div>

            {/* Results Grid */}
            <div className="flex-1 overflow-y-auto min-h-0 pr-1 space-y-4">
              {searching ? (
                <div className="flex flex-col items-center justify-center py-12 text-sm text-gray-500 font-semibold gap-2">
                  <Loader2 className="w-6 h-6 text-primary-blue animate-spin" />
                  Searching for movies and shows...
                </div>
              ) : results.length === 0 ? (
                <div className="text-center py-16 text-gray-550 space-y-3">
                  <Film className="w-12 h-12 text-gray-300 mx-auto" />
                  <p className="text-sm font-bold">
                    {query.trim() ? "No titles found matching your search" : "Type a movie or TV show title to search"}
                  </p>
                  {!query.trim() && (
                    <p className="text-xs text-gray-400 max-w-xs mx-auto">
                      Search is live! Search for movies and shows in real-time.
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-3.5">
                  {results.map((item) => (
                    <div
                      key={`${item.type}-${item.imdb_id}`}
                      className="flex gap-3 bg-white p-3 rounded-xl border border-gray-200 shadow-sm"
                    >
                      <div className="w-16 aspect-[2/3] bg-gray-100 rounded-lg overflow-hidden shrink-0 relative flex items-center justify-center">
                        {item.poster ? (
                          <>
                            <img
                              src={getPosterUrl(item.poster) || undefined}
                              alt={item.title}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                                const sibling = e.currentTarget.nextElementSibling;
                                if (sibling) {
                                  (sibling as HTMLElement).classList.remove('hidden');
                                  (sibling as HTMLElement).classList.add('flex');
                                }
                              }}
                            />
                            <div className="fallback-placeholder hidden absolute inset-0 w-full h-full items-center justify-center bg-gray-100 text-gray-400">
                              <Film className="w-6 h-6" />
                            </div>
                          </>
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gray-150 text-gray-400">
                            <Film className="w-6 h-6" />
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col justify-between min-w-0 flex-1">
                        <div className="space-y-1">
                          <div className="font-bold text-xs sm:text-sm text-gray-900 truncate" title={item.title}>
                            {item.title}
                          </div>
                          <div className="flex items-center gap-2 text-[10px] font-bold uppercase text-gray-500">
                            <span
                              className={`px-1.5 py-0.5 rounded-sm ${
                                item.type === "MOVIE"
                                  ? "bg-blue-55 text-primary-blue"
                                  : "bg-purple-55 text-purple"
                              }`}
                            >
                              {item.type}
                            </span>
                            {item.release_date && (
                              <span className="flex items-center gap-0.5">
                                <Calendar className="w-3 h-3" />
                                {item.release_date.split("-")[0]}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between mt-2">
                          <div className="flex items-center gap-0.5 text-xs text-gray-900 font-bold">
                            <Star className="w-3.5 h-3.5 text-yellow fill-yellow" />
                            {item.vote_average ? item.vote_average.toFixed(1) : "N/A"}
                          </div>
                          <button
                            onClick={() => handleAdd(item.imdb_id, item.type)}
                            disabled={addingId === item.imdb_id}
                            className="px-3 py-1.5 bg-[#00BBF9] text-white hover:bg-opacity-90 rounded-xl text-xs font-bold transition-all disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                          >
                            {addingId === item.imdb_id ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin" />
                                Adding...
                              </>
                            ) : (
                              <>
                                <Plus className="w-3 h-3" />
                                Add to Watchlist
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-gray-150 pt-4 mt-4 flex justify-between items-center text-[10px] text-gray-400 font-bold uppercase">
              <span>Bingelyyy search</span>
              <span>Decide together</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
