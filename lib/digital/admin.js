
import { createDigitalServerClient } from "./supabase";

export async function requireDigitalAdmin() {
  const supabase = await createDigitalServerClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      ok: false,
      status: 401,
      message: "Sign in required.",
    };
  }

  const { data, error } = await supabase.rpc("is_admin");

  if (error || data !== true) {
    return {
      ok: false,
      status: 403,
      message: "Admin access required.",
    };
  }

  return {
    ok: true,
    supabase,
    user,
  };
}
