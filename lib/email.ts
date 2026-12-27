import nodemailer from "nodemailer";
import { Resend } from "resend";

function hasSmtpConfig() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

export function isEmailConfigured(): boolean {
  return hasSmtpConfig() || Boolean(process.env.RESEND_API_KEY);
}

function getAppUrl() {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") ||
    "http://localhost:3009"
  );
}

async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ ok: boolean; error: string | null }> {
  try {
    // Prefer Gmail / Custom SMTP when configured (delivers to any recipient without a custom domain)
    if (hasSmtpConfig()) {
      const host = process.env.SMTP_HOST || "smtp.gmail.com";
      const port = Number(process.env.SMTP_PORT || 465);
      const user = process.env.SMTP_USER!;
      const pass = process.env.SMTP_PASS!;
      const senderName = process.env.SMTP_SENDER_NAME || "Fantastic_AUTH";

      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });

      await transporter.sendMail({
        from: `"${senderName}" <${user}>`,
        to: params.to,
        subject: params.subject,
        html: params.html,
      });

      return { ok: true, error: null };
    }

    // Fallback to Resend API if configured
    if (process.env.RESEND_API_KEY) {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const from =
        process.env.RESEND_FROM_EMAIL ||
        "Fantastic_AUTH <onboarding@resend.dev>";

      const { error } = await resend.emails.send({
        from,
        to: params.to,
        subject: params.subject,
        html: params.html,
      });

      if (error) {
        return { ok: false, error: error.message };
      }
      return { ok: true, error: null };
    }

    return {
      ok: false,
      error:
        "No email provider configured. Set SMTP_USER and SMTP_PASS in .env.",
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to send email.",
    };
  }
}

export async function sendBuyerSignupOtpEmail(params: {
  toEmail: string;
  fullName?: string | null;
  otp: string;
}): Promise<{ ok: boolean; error: string | null }> {
  const greeting = params.fullName ? `Hi ${params.fullName},` : "Hi,";

  return sendEmail({
    to: params.toEmail,
    subject: "Verify Your Email — Verification Code (OTP)",
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #111827; line-height: 1.6;">
        <h2 style="margin-bottom: 12px;">Verify Your Email</h2>
        <p>${greeting}</p>
        <p>Enter this 6-digit verification code to finish creating your Fantastic 2.0 buyer account:</p>
        <p style="font-size: 28px; font-weight: bold; letter-spacing: 6px; padding: 12px 18px; background: #f3f4f6; display: inline-block; border-radius: 8px; margin: 12px 0;">
          ${params.otp}
        </p>
        <p style="color: #6b7280; font-size: 13px; margin-top: 20px;">This code expires in 10 minutes. If you didn't request this, you can safely ignore this email.</p>
      </div>
    `,
  });
}

export async function sendEmployeeInviteEmail(params: {
  toEmail: string;
  fullName?: string | null;
}): Promise<{ ok: boolean; error: string | null }> {
  const loginUrl = `${getAppUrl()}/login`;
  const greeting = params.fullName ? `Hi ${params.fullName},` : "Hi,";

  return sendEmail({
    to: params.toEmail,
    subject: "You have been invited as an Employee — Fantastic 2.0",
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #111827; line-height: 1.6;">
        <h2 style="margin-bottom: 12px;">Welcome to Fantastic 2.0</h2>
        <p>${greeting}</p>
        <p>An administrator has granted you <strong>Employee</strong> access to the Fantastic 2.0 Order Portal.</p>
        <p>To sign in:</p>
        <ol>
          <li>Visit <a href="${loginUrl}" style="color: #2563eb;">${loginUrl}</a></li>
          <li>Select <strong>Authorized Person Login</strong></li>
          <li>Enter your email address (<strong>${params.toEmail}</strong>) and sign in with the one-time verification code (OTP) sent to your inbox.</li>
        </ol>
        <p style="color: #6b7280; font-size: 13px; margin-top: 24px;">If you did not expect this invitation, you can safely ignore this email.</p>
      </div>
    `,
  });
}

export async function sendOrderRejectedEmail(params: {
  toEmail: string;
  buyerName?: string | null;
  orderId: string;
  asin: string;
  brandName: string;
  productName: string;
  rejectedPhase: 1 | 2;
  rejectionNote: string;
}): Promise<{ ok: boolean; error: string | null }> {
  const orderUrl = `${getAppUrl()}/dashboard/orders/${params.orderId}`;
  const greeting = params.buyerName ? `Hi ${params.buyerName},` : "Hi,";
  const escapedNote = params.rejectionNote
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br/>");

  return sendEmail({
    to: params.toEmail,
    subject: `Alert: Your Phase ${params.rejectedPhase} Order Was Rejected — ASIN ${params.asin}`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #111827; line-height: 1.6;">
        <h2 style="color: #b91c1c; margin-bottom: 12px;">Order Rejected (Phase ${params.rejectedPhase})</h2>
        <p>${greeting}</p>
        <p>Your <strong>Phase ${params.rejectedPhase}</strong> order submission was rejected during review:</p>
        <div style="background: #f3f4f6; border-radius: 8px; padding: 14px 16px; margin: 16px 0; font-size: 14px;">
          <div><strong>ASIN:</strong> ${params.asin}</div>
          <div><strong>Brand:</strong> ${params.brandName}</div>
          <div><strong>Product:</strong> ${params.productName}</div>
        </div>
        <div style="background: #fef2f2; border: 1px solid #ef4444; border-radius: 8px; padding: 14px 16px; margin: 16px 0; color: #991b1b;">
          <div style="font-weight: 700; margin-bottom: 6px;">Reason / Note from Reviewer:</div>
          <div>${escapedNote}</div>
        </div>
        <p style="margin: 20px 0;">
          <a href="${orderUrl}" style="display: inline-block; background: #2563eb; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 6px; font-weight: 600;">
            View Rejected Order
          </a>
        </p>
        <p style="color: #6b7280; font-size: 13px; margin-top: 24px;">Fantastic 2.0 Team</p>
      </div>
    `,
  });
}

export async function sendPhase2ApprovedEmail(params: {
  toEmail: string;
  buyerName?: string | null;
  asin: string;
  brandName: string;
  productName: string;
  orderAmount: number;
}): Promise<{ ok: boolean; error: string | null }> {
  const greeting = params.buyerName ? `Hi ${params.buyerName},` : "Hi,";

  return sendEmail({
    to: params.toEmail,
    subject: `Phase 2 Approved — ASIN ${params.asin} (Save this email)`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #111827; line-height: 1.6;">
        <h2 style="color: #15803d; margin-bottom: 12px;">Your Phase 2 Has Been Approved!</h2>
        <p>${greeting}</p>
        <p>Your Phase 2 submission for the following order has been <strong>approved</strong>:</p>
        <div style="background: #f3f4f6; border-radius: 8px; padding: 14px 16px; margin: 16px 0; font-size: 14px;">
          <div><strong>ASIN:</strong> ${params.asin}</div>
          <div><strong>Brand:</strong> ${params.brandName}</div>
          <div><strong>Product:</strong> ${params.productName}</div>
          <div><strong>Order Amount:</strong> ₹${params.orderAmount}</div>
        </div>
        <p style="background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 12px 14px; font-weight: 600; color: #92400e;">
          Important: Please save or screenshot this email for your records.
        </p>
        <p style="color: #6b7280; font-size: 13px; margin-top: 24px;">Thank you — Fantastic 2.0 Team</p>
      </div>
    `,
  });
}

export async function sendPhase2ReminderEmail(params: {
  toEmail: string;
  buyerName?: string | null;
  orderId: string;
  asin: string;
  brandName: string;
  productName: string;
}): Promise<{ ok: boolean; error: string | null }> {
  const orderUrl = `${getAppUrl()}/dashboard/orders/${params.orderId}`;
  const greeting = params.buyerName ? `Hi ${params.buyerName},` : "Hi,";

  return sendEmail({
    to: params.toEmail,
    subject: `Reminder: Complete Phase 2 for ASIN ${params.asin} to Receive Payment`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #111827; line-height: 1.6;">
        <h2 style="margin-bottom: 12px;">Action Required: Complete Phase 2</h2>
        <p>${greeting}</p>
        <p>It has been <strong>20 days</strong> since you submitted Phase 1 for the order below, and we have not yet received your Phase 2 submission.</p>
        <div style="background: #f3f4f6; border-radius: 8px; padding: 14px 16px; margin: 16px 0; font-size: 14px;">
          <div><strong>ASIN:</strong> ${params.asin}</div>
          <div><strong>Brand:</strong> ${params.brandName}</div>
          <div><strong>Product:</strong> ${params.productName}</div>
        </div>
        <p>Please complete and submit your Phase 2 post-delivery details as soon as possible so that you can receive your payment.</p>
        <p style="margin: 20px 0;">
          <a href="${orderUrl}" style="display: inline-block; background: #2563eb; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 6px; font-weight: 600;">
            Complete Phase 2 Now
          </a>
        </p>
        <p style="color: #6b7280; font-size: 13px; margin-top: 24px;">Fantastic 2.0 Team</p>
      </div>
    `,
  });
}
