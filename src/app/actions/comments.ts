"use server";

import { createClient } from "@/utils/supabase/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { runNotificationWorkflow } from "@/lib/notifications";

export async function addComment(watchItemId: string, content: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Unauthorized" };

  const commentSchema = z.string().min(1, "Comment cannot be empty").max(1000, "Comment is too long");
  const result = commentSchema.safeParse(content);
  if (!result.success) return { error: result.error.issues[0].message };

  try {
    const { data: item, error: itemError } = await supabase
      .from("watch_items")
      .select("watchlist_id, title")
      .eq("id", watchItemId)
      .single();

    if (itemError || !item) return { error: "Item not found" };

    // Post comment
    const { data: comment, error: commentError } = await supabase
      .from("comments")
      .insert({
        watch_item_id: watchItemId,
        user_id: user.id,
        content,
      })
      .select()
      .single();

    if (commentError || !comment) {
      return { error: commentError?.message || "Failed to post comment" };
    }

    // Log activity
    await supabase.from("activities").insert({
      watchlist_id: item.watchlist_id,
      user_id: user.id,
      action: "COMMENTED",
      metadata: {
        title: item.title,
        commentId: comment.id,
        snippet: content.substring(0, 40) + (content.length > 40 ? "..." : ""),
      },
    });

    // Notify other watchlist members
    await runNotificationWorkflow({
      watchlistId: item.watchlist_id,
      actorId: user.id,
      actionType: "COMMENT_ADDED",
      metadata: { title: item.title, comment: content },
    });

    revalidatePath(`/dashboard/watchlists/${item.watchlist_id}`);
    return { success: true, commentId: comment.id };
  } catch (error) {
    console.error(error);
    return { error: "Failed to post comment" };
  }
}

export async function deleteComment(commentId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Unauthorized" };

  try {
    const { data: comment, error: commentError } = await supabase
      .from("comments")
      .select("watch_item_id, user_id")
      .eq("id", commentId)
      .single();

    if (commentError || !comment) return { error: "Comment not found" };

    // Allow deletion only by the author
    if (comment.user_id !== user.id) {
      return { error: "Permission denied" };
    }

    const { error: deleteError } = await supabase
      .from("comments")
      .delete()
      .eq("id", commentId);

    if (deleteError) return { error: deleteError.message };

    // Fetch item to get watchlist_id for revalidation
    const { data: item } = await supabase
      .from("watch_items")
      .select("watchlist_id")
      .eq("id", comment.watch_item_id)
      .single();

    if (item?.watchlist_id) {
      revalidatePath(`/dashboard/watchlists/${item.watchlist_id}`);
    }

    return { success: true };
  } catch (error) {
    console.error(error);
    return { error: "Failed to delete comment" };
  }
}
