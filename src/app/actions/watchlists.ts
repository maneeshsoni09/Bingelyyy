"use server";

import { createClient } from "@/utils/supabase/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { runNotificationWorkflow } from "@/lib/notifications";
import { sendEmail } from "@/lib/resend";
import { getEmailTemplate } from "@/lib/email-templates";

const watchlistSchema = z.object({
  title: z.string().min(1, "Title is required").max(100, "Title is too long"),
  description: z.string().max(500, "Description is too long").optional(),
  is_private: z.boolean().default(false),
});

export async function createWatchlist(formData: z.infer<typeof watchlistSchema>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Unauthorized" };

  const result = watchlistSchema.safeParse(formData);
  if (!result.success) {
    return { error: result.error.issues[0].message };
  }

  const { title, description, is_private } = result.data;

  try {
    // 1. Insert watchlist
    const { data: watchlist, error: listError } = await supabase
      .from("watchlists")
      .insert({
        title,
        description,
        is_private,
        owner_id: user.id,
      })
      .select()
      .single();

    if (listError || !watchlist) {
      console.error("List creation error:", listError);
      return { error: listError?.message || "Failed to create watchlist" };
    }

    // 2. Add owner to members list
    const { error: memberError } = await supabase
      .from("watchlist_members")
      .insert({
        watchlist_id: watchlist.id,
        user_id: user.id,
        role: "OWNER",
      });

    if (memberError) {
      console.error("Member insert error:", memberError);
      return { error: "Failed to establish watchlist owner" };
    }

    // 3. Log activity
    await supabase.from("activities").insert({
      watchlist_id: watchlist.id,
      user_id: user.id,
      action: "CREATED_WATCHLIST",
      metadata: { title },
    });

    revalidatePath("/dashboard");
    return { success: true, watchlistId: watchlist.id };
  } catch (error) {
    console.error(error);
    return { error: "Failed to create watchlist" };
  }
}

export async function updateWatchlist(
  watchlistId: string,
  formData: z.infer<typeof watchlistSchema>
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Unauthorized" };

  const result = watchlistSchema.safeParse(formData);
  if (!result.success) {
    return { error: result.error.issues[0].message };
  }

  const { title, description, is_private } = result.data;

  try {
    // Permission is verified by Supabase RLS policies automatically.
    // If the user doesn't own the list, the update query will not match any rows or fail.
    const { data: updatedList, error: updateError } = await supabase
      .from("watchlists")
      .update({ title, description, is_private })
      .eq("id", watchlistId)
      .eq("owner_id", user.id) // double check owner in query
      .select()
      .single();

    if (updateError || !updatedList) {
      return { error: updateError?.message || "Permission denied or watchlist not found" };
    }

    await supabase.from("activities").insert({
      watchlist_id: watchlistId,
      user_id: user.id,
      action: "UPDATED_WATCHLIST",
      metadata: { title },
    });

    revalidatePath(`/dashboard/watchlists/${watchlistId}`);
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    return { error: "Failed to update watchlist" };
  }
}

export async function deleteWatchlist(watchlistId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Unauthorized" };

  try {
    const { error: deleteError } = await supabase
      .from("watchlists")
      .delete()
      .eq("id", watchlistId)
      .eq("owner_id", user.id);

    if (deleteError) {
      return { error: deleteError.message };
    }

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    return { error: "Failed to delete watchlist" };
  }
}

export async function shareWatchlist(watchlistId: string, email: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Unauthorized" };

  const inviteSchema = z.string().email("Invalid email address");
  const result = inviteSchema.safeParse(email);
  if (!result.success) return { error: result.error.issues[0].message };

  try {
    // 1. Fetch watchlist detail to check owner and title
    const { data: watchlist, error: listError } = await supabase
      .from("watchlists")
      .select("title, owner_id")
      .eq("id", watchlistId)
      .single();

    if (listError || !watchlist) return { error: "Watchlist not found" };

    // Fetch inviter's name
    const { data: inviterProfile } = await supabase
      .from("profiles")
      .select("name")
      .eq("id", user.id)
      .single();
    const ownerName = inviterProfile?.name || "A friend";

    // 2. Fetch the user profile corresponding to the invitee email
    const { data: inviteeProfile, error: profileError } = await supabase
      .from("profiles")
      .select("id, name")
      .eq("email", email)
      .maybeSingle();

    if (!inviteeProfile) {
      // Case B: Invite is for an unregistered user. Log a pending invitation.
      const { error: inviteError } = await supabase
        .from("invitations")
        .insert({
          watchlist_id: watchlistId,
          email: email,
          invited_by: user.id,
          status: "PENDING"
        });

      if (inviteError) {
        if (inviteError.code === "23505") {
          return { error: "This email has already been invited to this watchlist." };
        }
        return { error: inviteError.message };
      }

      // Send signup invitation email
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      await sendEmail({
        to: email,
        subject: `🍿 Join ${watchlist.title} on Bingelyyy`,
        html: getEmailTemplate({
          title: `You've been invited!`,
          message: `<strong>${ownerName}</strong> has invited you to join their shared watchlist <strong>${watchlist.title}</strong> on Bingelyyy!<br/><br/>Sign up now to start choosing movies and TV shows together with your crew.`,
          buttonText: "Create Account",
          buttonUrl: `${appUrl}/login?email=${encodeURIComponent(email)}`,
        }),
      });

      return { success: true, pendingInvite: true };
    }

    // Case A: Invite is for a registered user.
    // Insert invitation history as ACCEPTED
    await supabase
      .from("invitations")
      .upsert(
        {
          watchlist_id: watchlistId,
          email: email,
          invited_by: user.id,
          status: "ACCEPTED"
        },
        { onConflict: "watchlist_id,email" }
      );

    // 3. Add to members
    const { error: memberError } = await supabase
      .from("watchlist_members")
      .insert({
        watchlist_id: watchlistId,
        user_id: inviteeProfile.id,
        role: "MEMBER",
      });

    if (memberError) {
      if (memberError.code === "23505") {
        return { error: "User is already a member of this watchlist" };
      }
      return { error: memberError.message };
    }

    // 4. Log activity
    await supabase.from("activities").insert({
      watchlist_id: watchlistId,
      user_id: inviteeProfile.id,
      action: "JOINED_WATCHLIST",
      metadata: { name: inviteeProfile.name || email },
    });

    // Fetch invitee's settings to check preferences
    const { data: inviteeSettings } = await supabase
      .from("profiles")
      .select("email, email_notifications, activity_notifications")
      .eq("id", inviteeProfile.id)
      .single();

    if (inviteeSettings) {
      // 5. Notify the invitee
      if (inviteeSettings.activity_notifications !== false) {
        await supabase.from("notifications").insert({
          user_id: inviteeProfile.id,
          title: `You were added to the watchlist "${watchlist.title}"!`,
          is_read: false,
        });
      }

      if (inviteeSettings.email_notifications !== false && inviteeSettings.email) {
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

        await sendEmail({
          to: inviteeSettings.email,
          subject: `🍿 Shared Watchlist: ${ownerName} added you to ${watchlist.title}`,
          html: getEmailTemplate({
            title: `Watchlist Shared With You`,
            message: `<strong>${ownerName}</strong> has added you to their shared watchlist <strong>${watchlist.title}</strong> on Bingelyyy! You can now view, add, vote, and discuss titles together.`,
            buttonText: "Go to Watchlist",
            buttonUrl: `${appUrl}/dashboard/watchlists/${watchlistId}`,
          }),
        });
      }
    }

    // 6. Notify other watchlist members that a new user has joined
    await runNotificationWorkflow({
      watchlistId,
      actorId: inviteeProfile.id,
      actionType: "USER_JOINED",
      metadata: { name: inviteeProfile.name || email },
    });

    revalidatePath(`/dashboard/watchlists/${watchlistId}`);
    return { success: true };
  } catch (error) {
    return { error: "Failed to share watchlist" };
  }
}

export async function duplicateWatchlist(watchlistId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Unauthorized" };

  try {
    // 1. Fetch source list details
    const { data: sourceList, error: listError } = await supabase
      .from("watchlists")
      .select("title, description, is_private")
      .eq("id", watchlistId)
      .single();

    if (listError || !sourceList) return { error: "Watchlist not found" };

    // 2. Fetch all source list watch items
    const { data: sourceItems, error: itemsError } = await supabase
      .from("watch_items")
      .select("imdb_id, title, type, poster, overview, genres, runtime")
      .eq("watchlist_id", watchlistId);

    if (itemsError) return { error: "Failed to retrieve source list items" };

    // 3. Create duplicate list
    const { data: duplicatedList, error: dupError } = await supabase
      .from("watchlists")
      .insert({
        title: `${sourceList.title} (Copy)`,
        description: sourceList.description,
        is_private: sourceList.is_private,
        owner_id: user.id,
      })
      .select()
      .single();

    if (dupError || !duplicatedList) return { error: "Failed to create duplicated watchlist" };

    // 4. Add owner to membership
    await supabase.from("watchlist_members").insert({
      watchlist_id: duplicatedList.id,
      user_id: user.id,
      role: "OWNER",
    });

    // 5. Clone items if any
    if (sourceItems && sourceItems.length > 0) {
      const itemsToInsert = sourceItems.map((item: any) => ({
        watchlist_id: duplicatedList.id,
        imdb_id: item.imdb_id,
        title: item.title,
        type: item.type,
        poster: item.poster,
        overview: item.overview,
        genres: item.genres,
        runtime: item.runtime,
        status: "TO_WATCH", // reset progress on clone
        added_by: user.id,
      }));

      const { error: batchError } = await supabase.from("watch_items").insert(itemsToInsert);
      if (batchError) console.error("Batch clone error:", batchError);
    }

    // 6. Log activity
    await supabase.from("activities").insert({
      watchlist_id: duplicatedList.id,
      user_id: user.id,
      action: "CREATED_WATCHLIST",
      metadata: { title: duplicatedList.title },
    });

    revalidatePath("/dashboard");
    return { success: true, watchlistId: duplicatedList.id };
  } catch (error) {
    console.error(error);
    return { error: "Failed to duplicate watchlist" };
  }
}
