import { createServerSupabase } from "@/lib/supabase/server";

export async function requireAdmin() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const allowedEmails = process.env.ADMIN_EMAILS?.split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean) ?? [];
  const emailAllowed = user.email
    ? allowedEmails.includes(user.email.toLowerCase())
    : false;

  if (user.app_metadata?.role !== "admin" || !emailAllowed) return null;
  return user;
}
