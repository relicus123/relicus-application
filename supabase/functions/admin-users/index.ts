import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

const ALLOWED_ROLES = new Set(["student", "therapist", "admin"]);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ success: false, error: "Method not allowed" }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return jsonResponse({ success: false, error: "Supabase environment is not configured" }, 503);
    }

    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return jsonResponse({ success: false, error: "Unauthorized: Missing bearer token" }, 401);
    }

    // 1. Verify caller JWT
    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false },
    });
    const { data: userData, error: userErr } = await authClient.auth.getUser(token);
    if (userErr || !userData?.user) {
      return jsonResponse({ success: false, error: "Unauthorized: Invalid session token" }, 401);
    }
    const callerId = userData.user.id;

    // 2. Verify caller is an active admin
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });
    const { data: callerProfile, error: profileErr } = await adminClient
      .from("profiles")
      .select("role, status")
      .eq("id", callerId)
      .maybeSingle();

    if (profileErr || callerProfile?.role !== "admin") {
      return jsonResponse({ success: false, error: "Forbidden: Admin privileges required" }, 403);
    }
    if (callerProfile.status === "suspended" || callerProfile.status === "banned") {
      return jsonResponse({ success: false, error: "Forbidden: Admin account is suspended" }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "");

    if (action === "create") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const fullName = String(body.full_name || "").trim();
      const username = String(body.username || "").trim() || email.split("@")[0];
      const phone = String(body.phone || "").trim();
      const role = ALLOWED_ROLES.has(String(body.role)) ? String(body.role) : "student";

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return jsonResponse({ success: false, error: "A valid email address is required" }, 400);
      }
      if (password.length < 8) {
        return jsonResponse({ success: false, error: "Initial password must be at least 8 characters" }, 400);
      }

      const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          username,
          full_name: fullName,
          phone,
        },
      });

      if (createErr || !created.user) {
        return jsonResponse({ success: false, error: createErr?.message || "Failed to create auth user" }, 400);
      }

      const newUserId = created.user.id;

      await adminClient.from("profiles").upsert([
        {
          id: newUserId,
          email,
          username,
          full_name: fullName,
          phone,
          role,
          status: "active",
        },
      ]);

      try {
        await adminClient.from("users").upsert([
          {
            id: newUserId,
            email,
            username,
            phone: phone || "",
          },
        ]);
      } catch {
        // Legacy users table optional
      }

      return jsonResponse({
        success: true,
        userId: newUserId,
        message: `User ${email} created successfully with role '${role}'.`,
      });
    }

    if (action === "reset_password") {
      const targetUserId = String(body.userId || "").trim();
      const targetEmail = String(body.email || "").trim().toLowerCase();
      const newPassword = String(body.newPassword || "");

      if (!targetUserId) {
        return jsonResponse({ success: false, error: "Target userId is required" }, 400);
      }

      if (newPassword.trim()) {
        if (newPassword.length < 8) {
          return jsonResponse({ success: false, error: "New password must be at least 8 characters" }, 400);
        }
        const { error: updErr } = await adminClient.auth.admin.updateUserById(targetUserId, {
          password: newPassword,
        });
        if (updErr) {
          return jsonResponse({ success: false, error: updErr.message }, 400);
        }
        return jsonResponse({
          success: true,
          message: `Password directly updated for ${targetEmail || targetUserId}.`,
        });
      }

      if (!targetEmail) {
        return jsonResponse({ success: false, error: "Provide a new password (min 8 chars) or a valid email" }, 400);
      }

      const { error: resetErr } = await authClient.auth.resetPasswordForEmail(targetEmail);
      if (resetErr) {
        return jsonResponse({ success: false, error: resetErr.message }, 400);
      }

      return jsonResponse({
        success: true,
        message: `Password recovery email sent to ${targetEmail}.`,
      });
    }

    if (action === "delete") {
      const targetUserId = String(body.userId || "").trim();
      if (!targetUserId) {
        return jsonResponse({ success: false, error: "Target userId is required" }, 400);
      }
      if (targetUserId === callerId) {
        return jsonResponse({ success: false, error: "Admins cannot delete their own active account" }, 400);
      }

      // Clean up relational user rows before deleting auth user
      const tablesByUserId = [
        "coaching_test_attempts",
        "coaching_doubts",
        "coaching_enrollments",
        "coaching_category_access",
        "coaching_test_exceptions",
        "coaching_profiles",
        "skills_certificate_requests",
        "mood_entries",
        "mindfulness_user_activities",
        "mindfulness_journals",
        "knownext_saved_items",
        "knownext_profiles",
        "knownext_roadmap_progress",
        "tuition_completed_assignments",
        "tuition_students",
        "tuition_parents",
      ];

      await Promise.allSettled([
        ...tablesByUserId.map((table) => adminClient.from(table).delete().eq("user_id", targetUserId)),
        adminClient.from("users").delete().eq("id", targetUserId),
        adminClient.from("profiles").delete().eq("id", targetUserId),
      ]);

      const { error: delAuthErr } = await adminClient.auth.admin.deleteUser(targetUserId);
      if (delAuthErr) {
        return jsonResponse({ success: false, error: `Relational data purged, but auth delete failed: ${delAuthErr.message}` }, 400);
      }

      return jsonResponse({
        success: true,
        message: "User account and all associated data permanently deleted.",
      });
    }

    return jsonResponse({ success: false, error: `Unsupported action '${action}'` }, 400);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal admin-users error";
    console.error("[admin-users Edge Function Error]:", err);
    return jsonResponse({ success: false, error: message }, 500);
  }
});
