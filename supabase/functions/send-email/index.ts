import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6";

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

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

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

    // Verify JWT & resolve caller identity
    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false },
    });
    const { data: userData, error: userErr } = await authClient.auth.getUser(token);
    if (userErr || !userData?.user) {
      return jsonResponse({ success: false, error: "Unauthorized: Invalid session token" }, 401);
    }

    // Verify caller has active admin role in profiles
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });
    const { data: callerProfile, error: profileErr } = await adminClient
      .from("profiles")
      .select("role, status")
      .eq("id", userData.user.id)
      .maybeSingle();

    if (profileErr || callerProfile?.role !== "admin") {
      return jsonResponse({ success: false, error: "Forbidden: Admin privileges required" }, 403);
    }
    if (callerProfile.status === "suspended" || callerProfile.status === "banned") {
      return jsonResponse({ success: false, error: "Forbidden: Admin account is suspended" }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const rawRecipients: string[] = Array.isArray(body.recipients)
      ? body.recipients
      : body.to
      ? [body.to]
      : [];

    const recipients = Array.from(
      new Set(
        rawRecipients
          .map((r) => String(r || "").trim().toLowerCase())
          .filter((r) => isValidEmail(r))
      )
    );

    if (recipients.length === 0) {
      return jsonResponse({ success: false, error: "No valid recipient email addresses provided" }, 400);
    }
    if (recipients.length > 500) {
      return jsonResponse({ success: false, error: "Recipient batch exceeds limit of 500 per request" }, 400);
    }

    // Build safe subject & content (escapes structured megaTest fields if provided)
    let subject = String(body.subject || "").trim();
    let text = String(body.text || "").trim();
    let html = typeof body.html === "string" ? body.html : undefined;

    if (body.megaTest && typeof body.megaTest === "object") {
      const m = body.megaTest;
      const safeTestName = escapeHtml(m.testName || "Mega Test");
      const safeExamName = escapeHtml(m.examName || "Course");
      const safeDate = escapeHtml(m.date || "TBA");
      const safeStart = escapeHtml(m.startTime || "");
      const safeEnd = escapeHtml(m.endTime || "");
      const safeDuration = escapeHtml(m.duration || "");

      subject = subject || `[Relicus] Scheduled Mega Test: ${String(m.testName || "Mega Test")} (${String(m.examName || "Course")})`;
      text =
        text ||
        `Dear Student,\n\nYour scheduled Mega Test "${String(m.testName || "")}" for ${String(m.examName || "")} is ready.\nDate: ${String(m.date || "")}\nTime Window: ${String(m.startTime || "")} - ${String(m.endTime || "")}\nDuration: ${String(m.duration || "")}\n\nOpen the Relicus App to attend.\nRelicus Entrance Coaching Team`;
      if (!html) {
        html = `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;">
          <h2 style="color:#1C4966;margin-top:0;">Scheduled Mega Test: ${safeTestName}</h2>
          <p>Course: <strong>${safeExamName}</strong></p>
          <p><strong>Date:</strong> ${safeDate}<br/><strong>Time:</strong> ${safeStart} - ${safeEnd}<br/><strong>Duration:</strong> ${safeDuration}</p>
          <p>Please log into the Relicus App during the scheduled window. This exam allows one attempt only.</p>
        </div>`;
      }
    }

    if (!subject || (!text && !html)) {
      return jsonResponse({ success: false, error: "Email subject and content are required" }, 400);
    }

    const host = Deno.env.get("SMTP_HOST") ?? "";
    const port = parseInt(Deno.env.get("SMTP_PORT") ?? "465", 10);
    const user = Deno.env.get("SMTP_USER") ?? "";
    const pass = (Deno.env.get("SMTP_PASS") ?? "").replace(/^"|"$/g, "");
    const from = Deno.env.get("SMTP_FROM") ?? `"Relicus Entrance Coaching" <${user || "info@relicus.in"}>`;

    if (!host || !user || !pass) {
      return jsonResponse({ success: false, error: "SMTP credentials are not configured in Edge Function secrets" }, 503);
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    const info = await transporter.sendMail({
      from,
      bcc: recipients,
      subject,
      text: text || undefined,
      html: html || undefined,
    });

    return jsonResponse({
      success: true,
      messageId: info.messageId,
      recipientCount: recipients.length,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to dispatch email";
    console.error("[send-email Edge Function Error]:", err);
    return jsonResponse({ success: false, error: message }, 500);
  }
});
