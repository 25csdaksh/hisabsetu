import nodemailer from "nodemailer";
import { Resend } from "resend";
import { env } from "../config/env.js";

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;
const gmailTransporter =
  env.GMAIL_USER && env.GMAIL_APP_PASSWORD
    ? nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: env.GMAIL_USER,
          pass: env.GMAIL_APP_PASSWORD,
        },
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
        localAddress: "0.0.0.0",
      })
    : null;

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail(message: EmailMessage): Promise<void> {
  if (gmailTransporter && env.GMAIL_USER) {
    await gmailTransporter.sendMail({
      from: `HisabSetu <${env.GMAIL_USER}>`,
      to: message.to,
      subject: message.subject,
      html: message.html,
    });
    return;
  }

  if (!resend) {
    if (env.NODE_ENV === "production") {
      console.warn("No email provider configured; email delivery skipped.");
    }
    return;
  }

  await resend.emails.send({
    from: env.EMAIL_FROM,
    to: message.to,
    subject: message.subject,
    html: message.html,
  });
}

export async function sendVerificationEmail(to: string, token: string): Promise<void> {
  const verifyUrl = `${env.APP_URL}/verify-email?token=${encodeURIComponent(token)}`;
  await sendEmail({
    to,
    subject: "Verify your HisabSetu email",
    html: `<p>Welcome to HisabSetu! Please verify your email by clicking <a href="${verifyUrl}">here</a>. This link expires in 24 hours.</p>`,
  });
}

export async function sendPasswordResetEmail(to: string, token: string): Promise<void> {
  const resetUrl = `${env.APP_URL}/reset-password?token=${encodeURIComponent(token)}`;
  await sendEmail({
    to,
    subject: "Reset your HisabSetu password",
    html: `<p>You requested a password reset. Click <a href="${resetUrl}">here</a> to set a new password. This link expires in 1 hour.</p>`,
  });
}

export interface GroupInvitationEmailResult {
  status: "NOT_SENT" | "SENT_TO_PROVIDER" | "FAILED";
  providerId?: string;
  error?: string;
}

export async function sendGroupInvitationEmail(params: {
  to: string;
  groupName: string;
  inviterName: string;
  inviteUrl: string;
  expiresAt: Date;
}): Promise<GroupInvitationEmailResult> {
  if (!gmailTransporter && !resend) {
    return {
      status: "NOT_SENT",
      error: "No email provider configured (set GMAIL_USER/GMAIL_APP_PASSWORD or RESEND_API_KEY)",
    };
  }

  const subject = `You're invited to join ${params.groupName} on HisabSetu!`;
  const expiresText = params.expiresAt.toUTCString();

  const text = [
    "Hello,",
    "",
    `${params.inviterName} has invited you to join the ${params.groupName} group on HisabSetu.`,
    "",
    "Manage shared expenses, split bills with friends and track who owes whom.",
    "",
    `Accept Invitation: ${params.inviteUrl}`,
    "",
    `This invitation expires on ${expiresText}.`,
    "",
    "— HisabSetu (Your Money. Your Hisab. Your Control.)",
  ].join("\n");

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background: #F8FAFC; color: #0F172A;">
      <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 16px; padding: 32px;">
        <h2 style="margin: 0 0 8px; color: #064E3B;">HisabSetu</h2>
        <p style="margin: 0 0 20px; font-size: 12px; color: #64748B;">Your Money. Your Hisab. Your Control.</p>
        <p style="font-size: 15px; line-height: 1.6;">Hello,</p>
        <p style="font-size: 15px; line-height: 1.6;">
          <strong>${params.inviterName}</strong> has invited you to join the <strong>${params.groupName}</strong> group on HisabSetu.
        </p>
        <p style="font-size: 14px; color: #475569; line-height: 1.6;">
          Manage shared expenses, split bills with friends and track who owes whom.
        </p>
        <div style="margin: 28px 0;">
          <a href="${params.inviteUrl}" style="display: inline-block; background: #059669; color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 24px; border-radius: 10px;">
            ACCEPT INVITATION
          </a>
        </div>
        <p style="font-size: 12px; color: #64748B;">
          This invitation expires on ${expiresText}.
        </p>
      </div>
    </div>
  `;

  try {
    if (gmailTransporter && env.GMAIL_USER) {
      const info = await gmailTransporter.sendMail({
        from: `HisabSetu <${env.GMAIL_USER}>`,
        to: params.to,
        subject,
        html,
        text,
      });
      return {
        status: "SENT_TO_PROVIDER",
        providerId: info.messageId,
      };
    }

    const response = await resend!.emails.send({
      from: env.EMAIL_FROM,
      to: params.to,
      subject,
      html,
      text,
    });

    if (response.error) {
      return {
        status: "FAILED",
        error: response.error.message,
      };
    }

    return {
      status: "SENT_TO_PROVIDER",
      providerId: response.data?.id,
    };
  } catch (err) {
    return {
      status: "FAILED",
      error: err instanceof Error ? err.message : "Failed to send email via Resend",
    };
  }
}
