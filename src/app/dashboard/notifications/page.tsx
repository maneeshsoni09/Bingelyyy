import React from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { markNotificationRead, markAllNotificationsRead } from "@/app/actions/notifications";
import EmptyState from "@/components/shared/empty-state";
import { Bell, Check, Inbox, Sparkles } from "lucide-react";
import { revalidatePath } from "next/cache";

export default async function NotificationsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const userId = user.id;

  // 1. Fetch user's notifications
  const { data: rawNotifications = [] } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  const notifications = rawNotifications || [];
  const unreadCount = notifications.filter((n: any) => !n.is_read).length;

  // Server Actions wrap to mark single read directly in server component (via form action)
  const handleMarkRead = async (formData: FormData) => {
    "use server";
    const id = formData.get("notificationId") as string;
    await markNotificationRead(id);
  };

  const handleMarkAllRead = async () => {
    "use server";
    await markAllNotificationsRead();
  };

  return (
    <div className="space-y-6 text-white">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gradient-to-r from-[#2A1B5D] to-[#161032] p-6 rounded-[32px] border border-white/10 shadow-2xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-32 h-32 bg-[#F15BB5]/10 rounded-full filter blur-2xl opacity-60 -mr-10 -mt-10 pointer-events-none" />

        <div className="space-y-1 z-10">
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight font-heading flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#F15BB5]" />
            Notifications
          </h1>
          <p className="text-xs text-gray-300 font-semibold font-heading">
            Keep track of list additions, upvotes, and comments.
          </p>
        </div>

        {unreadCount > 0 && (
          <form action={handleMarkAllRead} className="z-10">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-white/10 bg-white/5 hover:bg-white/10 text-gray-300 rounded-card text-xs font-bold shadow-sm transition-all cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              Mark all as read
            </button>
          </form>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          type="notifications"
          title="All clear!"
          description="You don't have any notifications right now. Activity on your watchlists will pop up here."
        />
      ) : (
        <div className="bg-[#2A1B5D]/40 backdrop-blur-sm rounded-[24px] border border-white/10 shadow-xl overflow-hidden">
          <div className="divide-y divide-white/5">
            {notifications.map((notification: any) => (
              <div
                key={notification.id}
                className={`p-5 flex items-start justify-between gap-4 transition-colors ${
                  !notification.is_read ? "bg-[#00BBF9]/5 border-l-2 border-l-[#00BBF9]" : ""
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                      !notification.is_read ? "bg-[#00BBF9] animate-pulse" : "bg-white/10"
                    }`}
                  />
                  <div className="space-y-1 text-left">
                    <p className={`text-sm leading-normal ${!notification.is_read ? "font-bold text-white" : "font-medium text-gray-300"}`}>
                      {notification.title}
                    </p>
                    <p className="text-[10px] text-gray-500 font-bold uppercase">
                      {new Date(notification.created_at).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>

                {!notification.is_read && (
                  <form action={handleMarkRead}>
                    <input type="hidden" name="notificationId" value={notification.id} />
                    <button
                      type="submit"
                      className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-gray-400 border border-white/10 transition-colors cursor-pointer"
                      title="Mark as read"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </form>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
