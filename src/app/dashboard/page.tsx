import React from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/server";
import CreateWatchlistDialog from "@/components/watchlist/create-watchlist-dialog";
import EmptyState from "@/components/shared/empty-state";
import RealtimeDashboardSync from "@/components/shared/realtime-dashboard-sync";
import { Film, Users, Calendar, ArrowRight, Lock, Globe, Sparkles } from "lucide-react";
import { redirect } from "next/navigation";


// Formats relative time
function formatRelativeTime(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffInMs = now.getTime() - date.getTime();
  const diffInSecs = Math.floor(diffInMs / 1000);
  const diffInMins = Math.floor(diffInSecs / 60);
  const diffInHours = Math.floor(diffInMins / 60);
  const diffInDays = Math.floor(diffInHours / 24);

  if (diffInSecs < 60) return "just now";
  if (diffInMins < 60) return `${diffInMins}m ago`;
  if (diffInHours < 24) return `${diffInHours}h ago`;
  return `${diffInDays}d ago`;
}

// Activity formatter helper
function renderActivityText(action: string, metadata: any) {
  switch (action) {
    case "CREATED_WATCHLIST":
      return `created the watchlist "${metadata?.title || "new list"}"`;
    case "JOINED_WATCHLIST":
      return `joined the watchlist`;
    case "ADDED_ITEM":
      return `added "${metadata?.title || "a title"}" (${metadata?.type === "MOVIE" ? "Movie" : "TV Show"})`;
    case "VOTED":
      return `upvoted "${metadata?.title || "a title"}"`;
    case "REMOVED_VOTE":
      return `removed their vote for "${metadata?.title || "a title"}"`;
    case "COMMENTED":
      return `commented: "${metadata?.snippet || ""}"`;
    case "STATUS_CHANGED":
      const statusMap: any = { TO_WATCH: "To Watch", WATCHING: "Watching", WATCHED: "Watched" };
      return `updated status of "${metadata?.title || "a title"}" to ${statusMap[metadata?.to] || metadata?.to}`;
    case "UPDATED_WATCHLIST":
      return `updated the watchlist settings`;
    default:
      return `performed an action`;
  }
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // 1. Fetch user's watchlists
  const { data: watchlists = [], error: listError } = await supabase
    .from("watchlists")
    .select(`
      id,
      title,
      description,
      is_private,
      created_at,
      owner_id,
      watchlist_members (
        id,
        user_id,
        role,
        profiles (
          id,
          name,
          avatar_url
        )
      ),
      watch_items (
        id
      )
    `)
    .order("created_at", { ascending: false });

  if (listError) console.error("Error fetching watchlists:", listError);

  // 2. Fetch global activities across all user's lists
  const { data: activities = [], error: activityError } = await supabase
    .from("activities")
    .select(`
      id,
      watchlist_id,
      action,
      metadata,
      created_at,
      profiles (
        name,
        avatar_url
      ),
      watchlists (
        id,
        title
      )
    `)
    .order("created_at", { ascending: false })
    .limit(8);

  if (activityError) console.error("Error fetching activities:", activityError);

  // Calculate some quick stats for the user
  const totalWatchlists = watchlists?.length || 0;
  const totalItemsCount = watchlists?.reduce((acc: number, curr: any) => acc + (curr.watch_items?.length || 0), 0) || 0;

  return (
    <div className="space-y-8 text-white">
      <RealtimeDashboardSync />
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 bg-gradient-to-r from-[#2A1B5D] to-[#161032] p-6 sm:p-8 rounded-[32px] border border-white/10 shadow-2xl relative overflow-hidden">
        {/* Decorative glows */}
        <div className="absolute right-0 top-0 w-32 h-32 bg-[#00BBF9]/10 rounded-full filter blur-2xl opacity-60 -mr-10 -mt-10 pointer-events-none" />
        <div className="absolute left-1/3 bottom-0 w-24 h-24 bg-[#9B5DE5]/10 rounded-full filter blur-xl opacity-40 -mb-10 pointer-events-none" />

        <div className="space-y-1.5 z-10">
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight font-heading flex items-center gap-2">
            Hey there!
            <Sparkles className="w-5 h-5 text-[#FEE440]" />
          </h1>
          <p className="text-sm text-gray-300 font-semibold font-heading">
            Ready to choose what to watch next with your crew?
          </p>
        </div>
        <div className="z-10">
          <CreateWatchlistDialog />
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#2A1B5D]/45 backdrop-blur-sm p-6 rounded-card border border-white/10 shadow-lg text-white">
          <span className="text-xs uppercase font-extrabold text-gray-400 block mb-1">Watchlists</span>
          <span className="text-3xl font-black text-white font-heading">{totalWatchlists}</span>
        </div>
        <div className="bg-[#2A1B5D]/45 backdrop-blur-sm p-6 rounded-card border border-white/10 shadow-lg text-white">
          <span className="text-xs uppercase font-extrabold text-gray-400 block mb-1">Total Titles</span>
          <span className="text-3xl font-black text-white font-heading">{totalItemsCount}</span>
        </div>
        <div className="bg-[#2A1B5D]/45 backdrop-blur-sm p-6 rounded-card border border-white/10 shadow-lg text-white">
          <span className="text-xs uppercase font-extrabold text-gray-400 block mb-1">Status</span>
          <span className="text-xs font-bold text-[#00BBF9] bg-[#00BBF9]/10 border border-[#00BBF9]/20 px-2.5 py-1 rounded-full inline-block mt-1">
            Active Choice
          </span>
        </div>
        <div className="bg-[#2A1B5D]/45 backdrop-blur-sm p-6 rounded-card border border-white/10 shadow-lg text-white">
          <span className="text-xs uppercase font-extrabold text-gray-400 block mb-1">Decisions Made</span>
          <span className="text-xs font-bold text-[#9B5DE5] bg-[#9B5DE5]/10 border border-[#9B5DE5]/20 px-2.5 py-1 rounded-full inline-block mt-1">
            100% Collaborative
          </span>
        </div>
      </div>

      <div className="grid md:grid-cols-12 gap-8 items-start">
        {/* Watchlists List Left */}
        <div className="md:col-span-8 space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-white font-heading flex items-center gap-2">
              <span className="w-2.5 h-5 bg-[#00F5D4] rounded-full inline-block"></span>
              Your Watchlists
            </h2>
          </div>

          {!watchlists || watchlists.length === 0 ? (
            <EmptyState type="watchlists" actionButton={<CreateWatchlistDialog />} />
          ) : (
            <div className="grid sm:grid-cols-2 gap-6">
              {watchlists.map((list: any) => (
                <Link
                  key={list.id}
                  href={`/dashboard/watchlists/${list.id}`}
                  className="group bg-[#2A1B5D]/40 backdrop-blur-sm p-6 rounded-[24px] border border-white/10 shadow-lg hover:shadow-2xl hover:border-[#00F5D4]/40 hover:bg-[#2A1B5D]/60 hover:scale-[1.02] transition-all duration-300 relative flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <h3 className="text-lg font-bold text-white group-hover:text-[#00F5D4] transition-colors font-heading truncate max-w-[80%]">
                        {list.title}
                      </h3>
                      {list.is_private ? (
                        <Lock className="w-4 h-4 text-[#9B5DE5]" />
                      ) : (
                        <Globe className="w-4 h-4 text-[#00F5D4]" />
                      )}
                    </div>
                    {list.description && (
                      <p className="text-xs text-gray-400 line-clamp-2 min-h-[32px] font-medium leading-relaxed">
                        {list.description}
                      </p>
                    )}
                  </div>

                  <div className="border-t border-white/5 mt-6 pt-4 flex justify-between items-center text-xs">
                    <span className="font-bold text-gray-300 flex items-center gap-1.5">
                      <Film className="w-4 h-4 text-[#9B5DE5]" />
                      {list.watch_items?.length || 0}{" "}
                      {(list.watch_items?.length || 0) === 1 ? "title" : "titles"}
                    </span>
                    <div className="flex -space-x-1.5 overflow-hidden">
                      {list.watchlist_members?.slice(0, 4).map((member: any) => (
                        <img
                          key={member.id}
                          className="inline-block h-6 w-6 rounded-full ring-2 ring-[#161032] object-cover"
                          src={
                            member.profiles?.avatar_url ||
                            `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(
                              member.profiles?.name || "user"
                            )}`
                          }
                          alt={member.profiles?.name || "Member"}
                        />
                      ))}
                      {(list.watchlist_members?.length || 0) > 4 && (
                        <span className="flex items-center justify-center h-6 w-6 rounded-full bg-[#161032] text-[10px] font-black text-white ring-2 ring-[#161032]">
                          +{list.watchlist_members.length - 4}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Global Activities Sidebar Right */}
        <div className="md:col-span-4 space-y-6">
          <h2 className="text-xl font-bold text-white font-heading flex items-center gap-2">
            <span className="w-2.5 h-5 bg-[#F15BB5] rounded-full inline-block"></span>
            Recent Activity
          </h2>

          <div className="bg-[#2A1B5D]/40 backdrop-blur-sm p-6 rounded-[24px] border border-white/10 shadow-xl space-y-4">
            {!activities || activities.length === 0 ? (
              <EmptyState
                type="activity"
                title="No activities yet"
                description="Activity details from your watchlists will appear here as things happen."
              />
            ) : (
              <div className="flow-root">
                <ul className="-mb-8">
                  {activities.map((activity: any, activityIdx: number) => (
                    <li key={activity.id}>
                      <div className="relative pb-8">
                        {activityIdx !== activities.length - 1 ? (
                          <span
                            className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-white/10"
                            aria-hidden="true"
                          />
                        ) : null}
                        <div className="relative flex space-x-3 items-start">
                          <div>
                            <img
                              className="h-8 w-8 rounded-full flex items-center justify-center ring-4 ring-[#2a1d5c] object-cover bg-white"
                              src={
                                activity.profiles?.avatar_url ||
                                `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(
                                  activity.profiles?.name || "user"
                                )}`
                              }
                              alt={activity.profiles?.name || "User"}
                            />
                          </div>
                          <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                            <div>
                              <p className="text-xs text-gray-300 leading-normal">
                                <span className="font-bold text-white">{activity.profiles?.name}</span>{" "}
                                {renderActivityText(activity.action, activity.metadata)}{" "}
                                <span className="text-gray-500">in</span>{" "}
                                <Link
                                  href={`/dashboard/watchlists/${activity.watchlist_id}`}
                                  className="font-bold text-[#00BBF9] hover:text-[#00F5D4]"
                                >
                                  {activity.watchlists?.title}
                                </Link>
                              </p>
                            </div>
                            <div className="text-right text-[10px] whitespace-nowrap text-gray-400 font-bold uppercase">
                              {formatRelativeTime(activity.created_at)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
