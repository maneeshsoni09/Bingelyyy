import { createClient } from "@/utils/supabase/server";
import { sendEmail } from "./resend";
import { getEmailTemplate } from "./email-templates";

interface SendNotificationWorkflowParams {
  watchlistId: string;
  actorId: string;
  actionType: "MOVIE_ADDED" | "MOVIE_REMOVED" | "VOTE_ADDED" | "COMMENT_ADDED" | "USER_JOINED" | "WATCH_STATUS_CHANGED";
  metadata: {
    title?: string;
    type?: string;
    poster?: string | null;
    comment?: string;
    status?: string;
    name?: string;
  };
}

export async function runNotificationWorkflow({
  watchlistId,
  actorId,
  actionType,
  metadata,
}: SendNotificationWorkflowParams) {
  const supabase = await createClient();

  // 1. Fetch the actor's profile to get their name
  const { data: actorProfile } = await supabase
    .from("profiles")
    .select("name")
    .eq("id", actorId)
    .single();
  const actorName = actorProfile?.name || "A crew member";

  // 2. Fetch the watchlist details (like title)
  const { data: watchlist } = await supabase
    .from("watchlists")
    .select("title")
    .eq("id", watchlistId)
    .single();
  const watchlistTitle = watchlist?.title || "Watchlist";

  // 3. Get all other members of the watchlist
  const { data: members } = await supabase
    .from("watchlist_members")
    .select(`
      user_id,
      profiles:user_id (
        email,
        email_notifications,
        activity_notifications
      )
    `)
    .eq("watchlist_id", watchlistId)
    .neq("user_id", actorId);

  if (!members || members.length === 0) return;

  // 4. Determine title and message for notification
  let notificationTitle = "";
  let emailSubject = "";
  let emailMessage = "";
  let imageUrl = metadata?.poster || null;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  switch (actionType) {
    case "MOVIE_ADDED":
      notificationTitle = `${actorName} added "${metadata.title}" to ${watchlistTitle}`;
      emailSubject = `🍿 New Watch: ${metadata.title} was added to ${watchlistTitle}`;
      emailMessage = `<strong>${actorName}</strong> just added the ${metadata.type === "TV" ? "TV Show" : "Movie"} <strong>${metadata.title}</strong> to your shared watchlist <strong>${watchlistTitle}</strong>. Let's decide if we want to watch it!`;
      break;

    case "MOVIE_REMOVED":
      notificationTitle = `${actorName} removed "${metadata.title}" from ${watchlistTitle}`;
      emailSubject = `🗑️ Title Removed: ${metadata.title} from ${watchlistTitle}`;
      emailMessage = `<strong>${actorName}</strong> removed <strong>${metadata.title}</strong> from your shared watchlist <strong>${watchlistTitle}</strong>.`;
      break;

    case "VOTE_ADDED":
      notificationTitle = `${actorName} voted on "${metadata.title}" in ${watchlistTitle}`;
      emailSubject = `❤️ New Vote: ${actorName} upvoted ${metadata.title}`;
      emailMessage = `<strong>${actorName}</strong> upvoted <strong>${metadata.title}</strong> in your shared watchlist <strong>${watchlistTitle}</strong>. It's getting popular!`;
      break;

    case "COMMENT_ADDED":
      notificationTitle = `${actorName} commented on "${metadata.title}"`;
      emailSubject = `💬 New Discussion: ${actorName} commented on ${metadata.title}`;
      emailMessage = `<strong>${actorName}</strong> left a comment on <strong>${metadata.title}</strong> in your shared watchlist <strong>${watchlistTitle}</strong>:<br/><br/><em>"${metadata.comment}"</em>`;
      break;

    case "USER_JOINED":
      notificationTitle = `${actorName} joined ${watchlistTitle}`;
      emailSubject = `🎉 New Member: ${actorName} joined ${watchlistTitle}`;
      emailMessage = `<strong>${actorName}</strong> has joined your shared watchlist <strong>${watchlistTitle}</strong>. They can now add, vote, and comment!`;
      break;

    case "WATCH_STATUS_CHANGED":
      const statusLabel = metadata.status === "WATCHED" ? "Watched" : metadata.status === "WATCHING" ? "Watching" : "To Watch";
      notificationTitle = `${actorName} marked "${metadata.title}" as ${statusLabel}`;
      emailSubject = `👀 Status Update: ${metadata.title} is now ${statusLabel}`;
      emailMessage = `<strong>${actorName}</strong> updated the status of <strong>${metadata.title}</strong> to <strong>${statusLabel}</strong> in your shared watchlist <strong>${watchlistTitle}</strong>.`;
      break;
      
    default:
      return;
  }

  // 5. Build notifications array to insert in bulk
  const notificationsToInsert = [];
  const emailsToSend = [];

  for (const member of members) {
    const profile = member.profiles as any;
    if (!profile) continue;

    // In-app notification if activity_notifications is enabled (default true)
    if (profile.activity_notifications !== false) {
      notificationsToInsert.push({
        user_id: member.user_id,
        title: notificationTitle,
        is_read: false,
      });
    }

    // Email notification if email_notifications is enabled (default true)
    if (profile.email_notifications !== false && profile.email) {
      emailsToSend.push({
        to: profile.email,
        subject: emailSubject,
        html: getEmailTemplate({
          title: notificationTitle,
          message: emailMessage,
          imageUrl,
          buttonText: "Open Watchlist",
          buttonUrl: `${appUrl}/dashboard/watchlists/${watchlistId}`,
        }),
      });
    }
  }

  // 6. Perform bulk insert for DB notifications
  if (notificationsToInsert.length > 0) {
    const { error: insertError } = await supabase
      .from("notifications")
      .insert(notificationsToInsert);
    if (insertError) {
      console.error("Failed to insert db notifications:", insertError);
    }
  }

  // 7. Send emails in parallel
  if (emailsToSend.length > 0) {
    await Promise.all(
      emailsToSend.map((email) => sendEmail(email))
    );
  }
}
