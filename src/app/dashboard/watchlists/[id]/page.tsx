import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import SearchMediaDialog from "@/components/watchlist/search-media-dialog";
import ShareWatchlistDialog from "@/components/watchlist/share-watchlist-dialog";
import EditWatchlistDialog from "@/components/watchlist/edit-watchlist-dialog";
import WatchlistItemCard from "@/components/watchlist/watchlist-item-card";
import RealtimeSyncClient from "@/components/watchlist/realtime-sync-client";
import EmptyState from "@/components/shared/empty-state";
import { Globe, Lock, ArrowLeft, Calendar, Film, Star, MessageSquare, Plus, Users, ShieldAlert, Award } from "lucide-react";

export const dynamic = "force-dynamic";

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

// Activity text formatter
function renderActivityText(action: string, metadata: any) {
  switch (action) {
    case "CREATED_WATCHLIST":
      return `created the watchlist`;
    case "JOINED_WATCHLIST":
      return `joined the watchlist`;
    case "ADDED_ITEM":
      return `added "${metadata?.title || "a title"}"`;
    case "VOTED":
      return `upvoted "${metadata?.title || "a title"}"`;
    case "REMOVED_VOTE":
      return `removed their vote for "${metadata?.title || "a title"}"`;
    case "COMMENTED":
      return `commented on "${metadata?.title || "a title"}"`;
    case "STATUS_CHANGED":
      const statusMap: any = { TO_WATCH: "To Watch", WATCHING: "Watching", WATCHED: "Watched" };
      return `updated status of "${metadata?.title || "a title"}" to ${statusMap[metadata?.to] || metadata?.to}`;
    case "UPDATED_WATCHLIST":
      return `updated the watchlist settings`;
    default:
      return `performed an action`;
  }
}

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ sortBy?: string; status?: string }>;
}

export default async function WatchlistDetailPage(props: PageProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const userId = user.id;
  const { id: watchlistId } = await props.params;
  const searchParams = await props.searchParams;

  const sortBy = searchParams.sortBy || "votes";
  const statusFilter = searchParams.status || "ALL";

  // 1. Fetch watchlist & verify membership
  const { data: watchlistRaw, error: watchlistError } = await supabase
    .from("watchlists")
    .select(`
      *,
      owner:profiles!owner_id (
        id,
        name,
        email,
        avatar_url
      ),
      members:watchlist_members (
        id,
        user_id,
        role,
        user:profiles!user_id (
          id,
          name,
          email,
          avatar_url
        )
      )
    `)
    .eq("id", watchlistId)
    .single();

  if (watchlistError || !watchlistRaw) {
    redirect("/dashboard");
  }

  // Map fields to match what frontend layout expects
  const watchlist = {
    ...watchlistRaw,
    owner: {
      ...watchlistRaw.owner,
      image: watchlistRaw.owner?.avatar_url || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(watchlistRaw.owner?.name || "user")}`
    },
    members: (watchlistRaw.members || []).map((m: any) => ({
      id: m.id,
      user_id: m.user_id,
      role: m.role,
      user: {
        id: m.user?.id,
        name: m.user?.name,
        email: m.user?.email,
        image: m.user?.avatar_url || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(m.user?.name || "user")}`
      }
    }))
  };

  const isMember = watchlist.members.some((m: any) => m.user_id === userId);
  const isOwner = watchlist.owner_id === userId;
  if (!isMember && !isOwner) {
    redirect("/dashboard");
  }

  // 2. Fetch watch items
  let itemsQuery = supabase
    .from("watch_items")
    .select(`
      *,
      user:profiles!added_by (
        id,
        name,
        email,
        avatar_url
      ),
      votes (
        id,
        watch_item_id,
        user_id,
        created_at
      ),
      comments (
        id,
        watch_item_id,
        user_id,
        content,
        created_at,
        user:profiles!user_id (
          id,
          name,
          email,
          avatar_url
        )
      ),
      watch_status (
        status,
        user_id
      )
    `)
    .eq("watchlist_id", watchlistId);

  const { data: rawItems = [], error: itemsError } = await itemsQuery.order("created_at", { ascending: false });

  if (itemsError) {
    console.error("Error fetching watch items:", itemsError);
  }

  // Map watch items structure to match what UI expects
  const items = (rawItems || []).map((item: any) => {
    const sortedComments = (item.comments || []).sort(
      (a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );

    const userStatusRecord = (item.watch_status || []).find((s: any) => s.user_id === userId);
    const userStatus = userStatusRecord ? userStatusRecord.status : "TO_WATCH";

    return {
      ...item,
      status: userStatus,
      user: {
        id: item.user?.id,
        name: item.user?.name,
        email: item.user?.email,
        image: item.user?.avatar_url || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(item.user?.name || "user")}`,
      },
      comments: sortedComments.map((c: any) => ({
        ...c,
        user: {
          id: c.user?.id,
          name: c.user?.name,
          email: c.user?.email,
          image: c.user?.avatar_url || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(c.user?.name || "user")}`,
        }
      }))
    };
  });

  // Filter items in memory by status
  let filteredItems = items;
  if (statusFilter !== "ALL") {
    filteredItems = items.filter((item: any) => item.status === statusFilter);
  }

  // Sort items in memory
  let sortedItems = [...filteredItems];
  if (sortBy === "votes") {
    sortedItems.sort((a, b) => b.votes.length - a.votes.length);
  }

  // 3. Fetch activities
  const { data: rawActivities = [], error: activitiesError } = await supabase
    .from("activities")
    .select(`
      *,
      user:profiles!user_id (
        id,
        name,
        email,
        avatar_url
      )
    `)
    .eq("watchlist_id", watchlistId)
    .order("created_at", { ascending: false })
    .limit(15);

  if (activitiesError) {
    console.error("Error fetching activities:", activitiesError);
  }

  const activities = (rawActivities || []).map((act: any) => ({
    ...act,
    created_at: new Date(act.created_at),
    user: {
      id: act.user?.id,
      name: act.user?.name,
      email: act.user?.email,
      image: act.user?.avatar_url || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(act.user?.name || "user")}`,
    }
  }));

  return (
    <div className="space-y-8 text-white">
      {/* Realtime listener mount */}
      <RealtimeSyncClient watchlistId={watchlistId} />

      {/* Breadcrumb Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
        <div className="flex gap-2 w-full sm:w-auto">
          {isOwner && (
            <EditWatchlistDialog
              watchlist={{
                id: watchlist.id,
                title: watchlist.title,
                description: watchlist.description || "",
                is_private: watchlist.is_private,
              }}
            />
          )}
          <ShareWatchlistDialog watchlistId={watchlistId} watchlistTitle={watchlist.title} />
          <SearchMediaDialog watchlistId={watchlistId} />
        </div>
      </div>

      {/* Main Watchlist Title card */}
      <div className="bg-gradient-to-r from-[#2A1B5D] to-[#161032] p-6 sm:p-8 rounded-[32px] border border-white/10 shadow-2xl relative overflow-hidden space-y-4">
        {/* Background elements */}
        <div className="absolute right-0 top-0 w-36 h-36 bg-[#9B5DE5]/10 rounded-full filter blur-2xl opacity-60 -mr-10 -mt-10 pointer-events-none" />
        <div className="absolute left-1/4 bottom-0 w-24 h-24 bg-[#00F5D4]/10 rounded-full filter blur-xl opacity-40 -mb-10 pointer-events-none" />

        <div className="z-10 relative space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-white font-heading">
              {watchlist.title}
            </h1>
            {watchlist.is_private ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#9B5DE5]/15 text-[#9B5DE5] border border-[#9B5DE5]/20 rounded-full text-[10px] font-bold uppercase">
                <Lock className="w-3 h-3" /> Private
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/20 rounded-full text-[10px] font-bold uppercase">
                <Globe className="w-3 h-3" /> Public
              </span>
            )}
          </div>
          {watchlist.description && (
            <p className="text-sm text-gray-300 max-w-2xl font-medium leading-relaxed">
              {watchlist.description}
            </p>
          )}
        </div>
      </div>

      {/* Grid Content */}
      <div className="grid md:grid-cols-12 gap-8 items-start">
        {/* Items Grid Left */}
        <div className="md:col-span-8 space-y-6">
          {/* Controls: Sorting and Filtering */}
          <div className="bg-[#2A1B5D]/40 backdrop-blur-sm px-5 py-4 border border-white/10 rounded-[24px] shadow-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            {/* Status tabs */}
            <div className="flex flex-wrap gap-1">
              {[
                { label: "All", value: "ALL" },
                { label: "To Watch 🍿", value: "TO_WATCH" },
                { label: "Watching 👀", value: "WATCHING" },
                { label: "Watched ✅", value: "WATCHED" },
              ].map((tab) => {
                const isSelected = statusFilter === tab.value;
                const url = `/dashboard/watchlists/${watchlistId}?sortBy=${sortBy}&status=${tab.value}`;

                return (
                  <Link
                    key={tab.value}
                    href={url}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all border cursor-pointer ${
                      isSelected
                        ? "bg-[#00BBF9] text-white border-transparent shadow-sm"
                        : "hover:bg-white/5 text-gray-300 bg-white/5 border-white/10"
                    }`}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </div>

            {/* Sorting Select */}
            <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase">
              <span>Sort By:</span>
              <div className="flex border border-white/10 rounded-xl overflow-hidden shadow-inner bg-black/30">
                <Link
                  href={`/dashboard/watchlists/${watchlistId}?sortBy=votes&status=${statusFilter}`}
                  className={`px-3 py-1.5 border-r border-white/10 transition-colors cursor-pointer ${
                    sortBy === "votes" ? "bg-[#161032] text-white" : "text-gray-400 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  Highest Voted
                </Link>
                <Link
                  href={`/dashboard/watchlists/${watchlistId}?sortBy=newest&status=${statusFilter}`}
                  className={`px-3 py-1.5 transition-colors cursor-pointer ${
                    sortBy === "newest" ? "bg-[#161032] text-white" : "text-gray-400 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  Recently Added
                </Link>
              </div>
            </div>
          </div>

          {/* Cards list */}
          {sortedItems.length === 0 ? (
            <EmptyState
              type="items"
              actionButton={<SearchMediaDialog watchlistId={watchlistId} />}
            />
          ) : (
            <div className="grid sm:grid-cols-1 md:grid-cols-1 lg:grid-cols-2 gap-6">
              {sortedItems.map((item) => (
                <WatchlistItemCard key={item.id} item={item} currentUserId={userId} />
              ))}
            </div>
          )}
        </div>

        {/* Sidebar Info Right */}
        <div className="md:col-span-4 space-y-6">
          {/* Members List */}
          <div className="bg-[#2A1B5D]/40 backdrop-blur-sm p-6 rounded-[24px] border border-white/10 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-white font-heading flex items-center gap-2">
              <Users className="w-5 h-5 text-[#9B5DE5]" />
              Members ({watchlist.members.length})
            </h3>
            <div className="divide-y divide-white/5 max-h-[200px] overflow-y-auto pr-1">
              {watchlist.members.map((member: any) => (
                <div key={member.id} className="flex justify-between items-center py-2.5">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={member.user.image || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(member.user.name || "user")}`}
                      alt={member.user.name || "User"}
                      className="w-8 h-8 rounded-full object-cover bg-white"
                    />
                    <div className="min-w-0 text-left">
                      <p className="text-xs font-bold text-white truncate">
                        {member.user.name}
                      </p>
                      <p className="text-[10px] text-gray-400 truncate">{member.user.email}</p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[8px] font-black tracking-wider uppercase border ${
                      member.role === "OWNER"
                        ? "bg-[#FEE440]/10 text-[#FEE440] border-[#FEE440]/20"
                        : "bg-white/5 text-gray-300 border-white/5"
                    }`}
                  >
                    {member.role === "OWNER" ? (
                      <>
                        <Award className="w-3 h-3 text-[#FEE440] shrink-0" /> Owner
                      </>
                    ) : (
                      "Member"
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Watchlist Activity Feed */}
          <div className="bg-[#2A1B5D]/40 backdrop-blur-sm p-6 rounded-[24px] border border-white/10 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-white font-heading flex items-center gap-2">
              <span className="w-2.5 h-5 bg-[#F15BB5] rounded-full inline-block"></span>
              Watchlist Feed
            </h3>
            {activities.length === 0 ? (
              <EmptyState
                type="activity"
                title="Quiet feed"
                description="Updates on votes and status will stream in real-time."
              />
            ) : (
              <div className="flow-root">
                <ul className="-mb-8 max-h-[350px] overflow-y-auto pr-1">
                  {activities.map((activity: any, activityIdx: number) => (
                    <li key={activity.id}>
                      <div className="relative pb-6">
                        {activityIdx !== activities.length - 1 ? (
                          <span
                            className="absolute top-4 left-3.5 -ml-px h-full w-0.5 bg-white/10"
                            aria-hidden="true"
                          />
                        ) : null}
                        <div className="relative flex space-x-2.5 items-start">
                          <img
                            className="h-7 w-7 rounded-full flex items-center justify-center ring-4 ring-[#2a1d5c] object-cover bg-white"
                            src={activity.user.image || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(activity.user.name || "user")}`}
                            alt={activity.user.name || "User"}
                          />
                          <div className="min-w-0 flex-1 pt-0.5 flex justify-between space-x-2">
                            <div className="text-left">
                              <p className="text-[11px] text-gray-300 leading-normal">
                                <span className="font-bold text-white">{activity.user.name}</span>{" "}
                                {renderActivityText(activity.action, activity.metadata)}
                              </p>
                            </div>
                            <div className="text-right text-[9px] text-gray-400 font-bold uppercase whitespace-nowrap">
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
