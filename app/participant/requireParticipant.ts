import "server-only";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requireParticipant(destination: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (
    error &&
    error.status !== 401 &&
    !/auth session missing/i.test(error.message)
  ) {
    throw new Error(`Could not verify your account: ${error.message}`);
  }

  if (!data.user) {
    redirect(`/login?next=${encodeURIComponent(destination)}`);
  }

  return { supabase, user: data.user };
}
