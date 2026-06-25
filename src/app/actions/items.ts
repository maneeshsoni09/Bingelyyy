"use server";

import { createClient } from "@/utils/supabase/server";
import { getMediaDetails } from "@/lib/omdb";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { runNotificationWorkflow } from "@/lib/notifications";

export async function addWatchItem(watchlistId: string, imdbId: string, type: "MOVIE" | "TV") {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Unauthorized" };

  try {
    // 1. Check if user is a member of the watchlist
    const { data: member, error: memberError } = await supabase
      .from("watchlist_members")
      .select("id")
      .eq("watchlist_id", watchlistId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (memberError || !member) {
      return { error: "You are not a member of this watchlist" };
    }

    // Check if item already exists in this watchlist
    const { data: existing, error: existingError } = await supabase
      .from("watch_items")
      .select("id")
      .eq("watchlist_id", watchlistId)
      .eq("imdb_id", imdbId)
      .maybeSingle();

    if (existing) {
      return { error: "This movie or show has already been added to the watchlist" };
    }

    // 2. Fetch details (caching / fallback handled inside helper)
    const details = await getMediaDetails(imdbId);
    if (!details) {
      return { error: "Failed to retrieve details. Please verify the title." };
    }

    // 3. Insert watch item
    const { data: item, error: insertError } = await supabase
      .from("watch_items")
      .insert({
        watchlist_id: watchlistId,
        imdb_id: imdbId,
        title: details.title,
        type: details.type,
        poster: details.poster,
        overview: details.overview,
        genres: details.genres,
        runtime: details.runtime,
        status: "TO_WATCH",
        added_by: user.id,
      })
      .select()
      .single();

    if (insertError || !item) {
      console.error(insertError);
      return { error: insertError?.message || "Failed to add item" };
    }

    // 4. Log activity
    await supabase.from("activities").insert({
      watchlist_id: watchlistId,
      user_id: user.id,
      action: "ADDED_ITEM",
      metadata: { title: details.title, type: details.type },
    });

    // 5. Send notifications to other watchlist members
    await runNotificationWorkflow({
      watchlistId,
      actorId: user.id,
      actionType: "MOVIE_ADDED",
      metadata: { title: details.title, type: details.type, poster: details.poster },
    });

    revalidatePath(`/dashboard/watchlists/${watchlistId}`);
    return { success: true, itemId: item.id };
  } catch (error) {
    console.error(error);
    return { error: "Failed to add watch item" };
  }
}

export async function removeWatchItem(watchItemId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Unauthorized" };

  try {
    // 1. Fetch item to find watchlist ID
    const { data: item, error: itemError } = await supabase
      .from("watch_items")
      .select("watchlist_id, title")
      .eq("id", watchItemId)
      .single();

    if (itemError || !item) return { error: "Item not found" };

    // Supabase RLS will verify if the user belongs to the watchlist.
    const { error: deleteError } = await supabase
      .from("watch_items")
      .delete()
      .eq("id", watchItemId);

    if (deleteError) {
      return { error: deleteError.message };
    }

    // Log activity
    await supabase.from("activities").insert({
      watchlist_id: item.watchlist_id,
      user_id: user.id,
      action: "REMOVED_ITEM",
      metadata: { title: item.title },
    });

    // Trigger notification workflow
    await runNotificationWorkflow({
      watchlistId: item.watchlist_id,
      actorId: user.id,
      actionType: "MOVIE_REMOVED",
      metadata: { title: item.title },
    });

    revalidatePath(`/dashboard/watchlists/${item.watchlist_id}`);
    return { success: true };
  } catch (error) {
    return { error: "Failed to delete item" };
  }
}

export async function toggleVote(watchItemId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Unauthorized" };

  try {
    const { data: item, error: itemError } = await supabase
      .from("watch_items")
      .select("watchlist_id, title")
      .eq("id", watchItemId)
      .single();

    if (itemError || !item) return { error: "Item not found" };

    // Check if vote already exists
    const { data: existingVote, error: selectVoteError } = await supabase
      .from("votes")
      .select("id")
      .eq("watch_item_id", watchItemId)
      .eq("user_id", user.id)
      .maybeSingle();

    let voted = false;

    if (existingVote) {
      // Remove vote
      const { error: deleteError } = await supabase
        .from("votes")
        .delete()
        .eq("id", existingVote.id);

      if (deleteError) return { error: deleteError.message };

      // Log activity
      await supabase.from("activities").insert({
        watchlist_id: item.watchlist_id,
        user_id: user.id,
        action: "REMOVED_VOTE",
        metadata: { title: item.title },
      });
    } else {
      // Add vote
      const { error: insertError } = await supabase
        .from("votes")
        .insert({
          watch_item_id: watchItemId,
          user_id: user.id,
        });

      if (insertError) return { error: insertError.message };
      voted = true;

      // Log activity
      await supabase.from("activities").insert({
        watchlist_id: item.watchlist_id,
        user_id: user.id,
        action: "VOTED",
        metadata: { title: item.title },
      });

      // Trigger notification workflow
      await runNotificationWorkflow({
        watchlistId: item.watchlist_id,
        actorId: user.id,
        actionType: "VOTE_ADDED",
        metadata: { title: item.title },
      });
    }

    revalidatePath(`/dashboard/watchlists/${item.watchlist_id}`);
    return { success: true, voted };
  } catch (error) {
    console.error(error);
    return { error: "Failed to toggle vote" };
  }
}

export async function updateItemStatus(
  watchItemId: string,
  status: "TO_WATCH" | "WATCHING" | "WATCHED"
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Unauthorized" };

  const statusSchema = z.enum(["TO_WATCH", "WATCHING", "WATCHED"]);
  if (!statusSchema.safeParse(status).success) {
    return { error: "Invalid status value" };
  }

  try {
    const { data: item, error: itemError } = await supabase
      .from("watch_items")
      .select("watchlist_id, title")
      .eq("id", watchItemId)
      .single();

    if (itemError || !item) return { error: "Item not found" };

    // Fetch the previous status (if any) for the user's specific watch_status
    const { data: currentStatusRecord } = await supabase
      .from("watch_status")
      .select("status")
      .eq("watch_item_id", watchItemId)
      .eq("user_id", user.id)
      .maybeSingle();

    const oldStatus = currentStatusRecord ? currentStatusRecord.status : "TO_WATCH";

    // Upsert status in public.watch_status
    const { error: updateError } = await supabase
      .from("watch_status")
      .upsert(
        {
          watch_item_id: watchItemId,
          user_id: user.id,
          status,
          updated_at: new Date().toISOString()
        },
        { onConflict: "watch_item_id,user_id" }
      );

    if (updateError) return { error: updateError.message };

    // Log activity
    await supabase.from("activities").insert({
      watchlist_id: item.watchlist_id,
      user_id: user.id,
      action: "STATUS_CHANGED",
      metadata: { title: item.title, from: oldStatus, to: status },
    });

    // Trigger notification workflow
    await runNotificationWorkflow({
      watchlistId: item.watchlist_id,
      actorId: user.id,
      actionType: "WATCH_STATUS_CHANGED",
      metadata: { title: item.title, status },
    });

    revalidatePath(`/dashboard/watchlists/${item.watchlist_id}`);
    return { success: true };
  } catch (error) {
    console.error(error);
    return { error: "Failed to update watch status" };
  }
}
