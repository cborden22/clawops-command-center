import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { callerFromRequest } from "./server-backend.server";

const InputSchema = z.object({
  email: z.string().trim().min(1, "Email is required").max(320).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email format"),
  role: z.string().max(50).optional(),
  inviter_name: z.string().max(500).optional(),
});

/** Emails a team invitation. Only signed-in users can send one. */
export const sendTeamInvite = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data }): Promise<{ success: true }> => {
    const user = await callerFromRequest();
    if (!user) throw new Error("Unauthorized");

    const resendApiKey = process.env["RESEND_API_KEY"];
    if (!resendApiKey) {
      console.error("RESEND_API_KEY not configured");
      throw new Error("Email service not configured");
    }

    const { email, role, inviter_name } = data;
    const baseUrl = process.env["APP_BASE_URL"] || "https://clawops.com";
    const roleLabel = role === "manager" ? "Manager" : "Technician";
    // Sanitize inviter_name to prevent XSS in emails
    const sanitizedInviterName = (inviter_name || "A ClawOps user")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .slice(0, 100); // Limit length

    const emailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Team Invitation</title>
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1a1a1a; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 32px; border-radius: 12px 12px 0 0; text-align: center;">
          <h1 style="margin: 0; color: #000; font-size: 28px;">🎉 You're Invited!</h1>
          <p style="margin: 12px 0 0 0; color: #000; font-size: 16px;">Join the team on ClawOps</p>
        </div>
        
        <div style="background: #ffffff; border: 1px solid #e5e7eb; border-top: none; padding: 32px; border-radius: 0 0 12px 12px;">
          <p style="font-size: 16px; color: #374151;">
            <strong>${sanitizedInviterName}</strong> has invited you to join their team as a <strong>${roleLabel}</strong>.
          </p>

          <div style="background: #f9fafb; border-radius: 8px; padding: 20px; margin: 24px 0;">
            <h2 style="margin: 0 0 12px 0; font-size: 16px; color: #374151;">What you can do:</h2>
            <ul style="margin: 0; padding-left: 20px; color: #6b7280;">
              <li>View and manage maintenance reports</li>
              <li>Track inventory and locations</li>
              <li>Collaborate with your team in real-time</li>
            </ul>
          </div>

          <div style="text-align: center; margin-top: 32px;">
            <a href="${baseUrl}/auth" 
               style="display: inline-block; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: #000; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">
              Accept Invitation
            </a>
          </div>

          <p style="text-align: center; color: #9ca3af; font-size: 14px; margin-top: 24px;">
            Create an account or sign in with <strong>${email.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</strong> to get started.
          </p>
        </div>

        <p style="text-align: center; color: #9ca3af; font-size: 12px; margin-top: 24px;">
          This invitation was sent by ClawOps. If you didn't expect this email, you can safely ignore it.
        </p>
      </body>
      </html>
    `;

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendApiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: "ClawOps <noreply@clawops.com>",
          to: [email],
          subject: `${sanitizedInviterName} invited you to join their team on ClawOps`,
          html: emailHtml,
        }),
      });
      if (!response.ok) throw new Error(`Resend responded ${response.status}: ${await response.text()}`);
      console.log("Team invite email sent:", await response.json());
    } catch (error) {
      console.error("Error sending invite email:", error);
      throw new Error("Failed to send invitation email");
    }

    return { success: true };
  });
