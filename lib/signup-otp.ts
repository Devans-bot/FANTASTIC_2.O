import crypto from "crypto";

function getSigningSecret(): string {
  return (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.CRON_SECRET ||
    "fallback-signup-otp-secret"
  );
}

export function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function createSignupOtpToken(email: string, otp: string): string {
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes
  const payload = `${email.toLowerCase()}|${otp}|${expiresAt}`;
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");
  return Buffer.from(`${expiresAt}.${sig}`).toString("base64url");
}

export function verifySignupOtpToken(
  token: string,
  email: string,
  otp: string
): { valid: boolean; reason?: string } {
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const [expStr, sig] = decoded.split(".");
    const expiresAt = Number(expStr);
    if (!sig || !Number.isFinite(expiresAt)) {
      return { valid: false, reason: "Invalid verification session." };
    }
    if (Date.now() > expiresAt) {
      return {
        valid: false,
        reason: "Verification code expired. Please click Resend OTP.",
      };
    }

    const payload = `${email.toLowerCase()}|${otp.trim()}|${expiresAt}`;
    const expectedSig = crypto
      .createHmac("sha256", getSigningSecret())
      .update(payload)
      .digest("hex");

    const sigBuf = Buffer.from(sig, "utf8");
    const expectedBuf = Buffer.from(expectedSig, "utf8");
    if (
      sigBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return { valid: false, reason: "Invalid verification code." };
    }

    return { valid: true };
  } catch {
    return { valid: false, reason: "Invalid verification session." };
  }
}
