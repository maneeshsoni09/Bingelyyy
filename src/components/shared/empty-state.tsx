import React from "react";
import { Film, Inbox, MessageSquare, AlertCircle, Sparkles } from "lucide-react";

interface EmptyStateProps {
  type: "watchlists" | "notifications" | "items" | "comments" | "activity";
  title?: string;
  description?: string;
  actionButton?: React.ReactNode;
}

export default function EmptyState({
  type,
  title,
  description,
  actionButton,
}: EmptyStateProps) {
  // Configs for different empty states
  const configs = {
    watchlists: {
      icon: (
        <div className="relative">
          <Film className="w-12 h-12 text-[#00BBF9] animate-pulse" />
          <Sparkles className="w-5 h-5 text-[#FEE440] absolute -top-1 -right-1" />
        </div>
      ),
      defaultTitle: "No watchlists yet",
      defaultDescription: "Create a shared watchlist and invite your friends to start voting on what to watch next!",
      shadowStyle: "shadow-[0_0_40px_rgba(0,187,249,0.08)]",
    },
    notifications: {
      icon: <Inbox className="w-12 h-12 text-[#F15BB5]" />,
      defaultTitle: "All caught up!",
      defaultDescription: "You don't have any unread notifications. We'll let you know when the fun starts.",
      shadowStyle: "shadow-[0_0_40px_rgba(241,91,181,0.08)]",
    },
    items: {
      icon: (
        <div className="relative">
          <Film className="w-12 h-12 text-[#9B5DE5]" />
          <AlertCircle className="w-5 h-5 text-[#00F5D4] absolute -bottom-1 -right-1" />
        </div>
      ),
      defaultTitle: "Your watchlist is empty",
      defaultDescription: "Search for movies or TV shows above to add your first title to this watchlist!",
      shadowStyle: "shadow-[0_0_40px_rgba(155,93,229,0.08)]",
    },
    comments: {
      icon: <MessageSquare className="w-12 h-12 text-[#00F5D4]" />,
      defaultTitle: "No comments yet",
      defaultDescription: "Be the first to speak! Start the conversation about this title below.",
      shadowStyle: "shadow-[0_0_40px_rgba(0,245,212,0.08)]",
    },
    activity: {
      icon: <AlertCircle className="w-12 h-12 text-[#FEE440]" />,
      defaultTitle: "Quiet on set...",
      defaultDescription: "No activity has been recorded yet. Watchlist actions will show up here.",
      shadowStyle: "shadow-[0_0_40px_rgba(254,228,64,0.08)]",
    },
  };

  const current = configs[type];

  return (
    <div className={`flex flex-col items-center justify-center text-center p-8 md:p-12 border border-dashed border-white/10 rounded-[24px] bg-[#2A1B5D]/20 backdrop-blur-xs transition-all duration-300 hover:border-white/20 ${current.shadowStyle}`}>
      <div className="mb-4 p-4 bg-[#161032]/60 border border-white/5 rounded-full shadow-inner">
        {current.icon}
      </div>
      <h3 className="text-lg font-bold text-white mb-2 font-heading">
        {title || current.defaultTitle}
      </h3>
      <p className="text-xs text-gray-300 max-w-sm mb-6 leading-relaxed">
        {description || current.defaultDescription}
      </p>
      {actionButton && <div className="animate-bounce-subtle">{actionButton}</div>}
    </div>
  );
}
