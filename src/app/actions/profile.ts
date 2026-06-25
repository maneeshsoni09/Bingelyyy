"use server";

import { createClient } from "@/utils/supabase/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";

const settingsEditSchema = z.object({
  name: z.string().min(1, "Display Name is required").max(50, "Display Name is too long"),
  username: z
    .string()
    .min(1, "Username is required")
    .max(30, "Username is too long")
    .regex(/^[a-zA-Z0-9_.-]+$/, "Username can only contain alphanumeric characters, underscores, dots, or hyphens"),
  avatar_url: z.string().url("Invalid avatar image URL").or(z.string().length(0)),
  favorite_genres: z.array(z.string()).default([]),
  favorite_platforms: z.array(z.string()).default([]),
  email_notifications: z.boolean().default(true),
  activity_notifications: z.boolean().default(true),
  invite_preference: z.enum(["anyone", "members", "none"]).default("anyone"),
  share_watchlists_publicly: z.boolean().default(true),
});

export async function updateUserSettings(formData: z.infer<typeof settingsEditSchema>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const result = settingsEditSchema.safeParse(formData);
  if (!result.success) {
    return { error: result.error.issues[0].message };
  }

  const {
    name,
    username,
    avatar_url,
    favorite_genres,
    favorite_platforms,
    email_notifications,
    activity_notifications,
    invite_preference,
    share_watchlists_publicly,
  } = result.data;
  const lowerUsername = username.toLowerCase();

  try {
    // 1. Check if username is already taken by another user
    const { data: existingUser, error: checkError } = await supabase
      .from("profiles")
      .select("id")
      .eq("username", lowerUsername)
      .neq("id", user.id)
      .maybeSingle();

    if (checkError) {
      console.error("Username check error:", checkError);
      return { error: "Failed to validate username availability" };
    }

    if (existingUser) {
      return { error: "Username is already taken" };
    }

    // 2. Perform the update
    const updateData: any = {
      name: name.trim(),
      username: lowerUsername,
      favorite_genres,
      favorite_platforms,
      email_notifications,
      activity_notifications,
      invite_preference,
      share_watchlists_publicly,
    };

    if (avatar_url) {
      updateData.avatar_url = avatar_url;
    }

    const { error: updateError } = await supabase
      .from("profiles")
      .update(updateData)
      .eq("id", user.id);

    if (updateError) {
      console.error("Profile settings update error:", updateError);
      return { error: updateError.message || "Failed to update settings" };
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/settings");

    return { success: true };
  } catch (error) {
    console.error(error);
    return { error: "An unexpected error occurred while updating settings" };
  }
}

// Wrapper for backward compatibility
export async function updateUserProfile(formData: {
  name: string;
  username: string;
  avatar_url: string;
}) {
  return updateUserSettings({
    ...formData,
    favorite_genres: [],
    favorite_platforms: [],
    email_notifications: true,
    activity_notifications: true,
    invite_preference: "anyone",
    share_watchlists_publicly: true,
  });
}
