"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import Logo from "@/components/brand/Logo";
import ThemeToggle from "@/components/common/ThemeToggle";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

type LoginMode = "buyer_login" | "buyer_register" | "authorized_otp";

export default function LoginPage() {
  const [mode, setMode] = useState<LoginMode>("buyer_login");

  // Buyer login state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Buyer register state
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regOtpSent, setRegOtpSent] = useState(false);
  const [regOtpCode, setRegOtpCode] = useState("");
  const [regOtpToken, setRegOtpToken] = useState("");

  // Authorized Person OTP state
  const [authEmail, setAuthEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const router = useRouter();
  const supabase = createClient();

  const switchMode = (nextMode: LoginMode) => {
    setMode(nextMode);
    setError(null);
    setInfo(null);
    setOtpSent(false);
    setOtpCode("");
    setRegOtpSent(false);
    setRegOtpCode("");
    setRegOtpToken("");
  };

  const handleBuyerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    const { data, error: signInError } = await supabase.auth.signInWithPassword(
      {
        email: email.trim(),
        password,
      }
    );

    if (signInError || !data.user) {
      setError(signInError?.message ?? "Invalid email or password.");
      setLoading(false);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError) {
      setError("Unable to load user profile. Please try again.");
      setLoading(false);
      return;
    }

    // OTP-only enforcement for Admin & Employee
    if (profile?.role === "admin" || profile?.role === "employee") {
      await supabase.auth.signOut();
      setError(
        "Admin and Employee accounts must sign in using Authorized Person Login (OTP)."
      );
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  };

  const handleBuyerRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (regPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    const trimmedEmail = regEmail.trim().toLowerCase();
    const trimmedName = regName.trim();

    try {
      const res = await fetch("/api/auth/buyer-signup/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          fullName: trimmedName,
          password: regPassword,
        }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.token) {
        setError(json.error ?? "Failed to send verification code.");
        setLoading(false);
        return;
      }

      setRegOtpToken(json.token);
      setRegOtpSent(true);
      setInfo(
        `A 6-digit verification code (OTP) has been sent to ${trimmedEmail}. Enter it below to verify your account.`
      );
      setLoading(false);
    } catch {
      setError("Network error while sending verification code.");
      setLoading(false);
    }
  };

  const handleVerifyBuyerSignupOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    const trimmedEmail = regEmail.trim().toLowerCase();
    const trimmedName = regName.trim();

    try {
      const res = await fetch("/api/auth/buyer-signup/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          fullName: trimmedName,
          password: regPassword,
          otp: regOtpCode.trim(),
          token: regOtpToken,
        }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(json.error ?? "Invalid or expired OTP code.");
        setLoading(false);
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password: regPassword,
      });

      if (signInError) {
        setInfo("Account verified! Please sign in with your password.");
        setMode("buyer_login");
        setEmail(trimmedEmail);
        setPassword("");
        setLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while verifying OTP.");
      setLoading(false);
    }
  };

  const handleResendBuyerOtp = async () => {
    setError(null);
    setInfo(null);
    setLoading(true);

    const trimmedEmail = regEmail.trim().toLowerCase();
    try {
      const res = await fetch("/api/auth/buyer-signup/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          fullName: regName.trim(),
          password: regPassword,
        }),
      });
      const json = await res.json().catch(() => ({}));
      setLoading(false);

      if (!res.ok || !json.token) {
        setError(json.error ?? "Failed to resend verification code.");
        return;
      }

      setRegOtpToken(json.token);
      setInfo(`A new 6-digit verification code has been sent to ${trimmedEmail}.`);
    } catch {
      setLoading(false);
      setError("Network error while resending verification code.");
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    const normalizedEmail = authEmail.trim().toLowerCase();

    try {
      const checkRes = await fetch("/api/auth/check-authorized", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
      });

      const checkJson = await checkRes.json();

      if (!checkRes.ok) {
        setError(checkJson.error ?? "Unable to verify authorization.");
        setLoading(false);
        return;
      }

      if (!checkJson.authorized) {
        setError(
          "You are not authorized. Please go back for Buyer Login."
        );
        setLoading(false);
        return;
      }

      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: normalizedEmail,
        options: {
          shouldCreateUser: false,
        },
      });

      if (otpError) {
        setError(otpError.message);
        setLoading(false);
        return;
      }

      setOtpSent(true);
      setInfo(
        `A one-time verification code has been sent to ${normalizedEmail}.`
      );
      setLoading(false);
    } catch {
      setError("Network error while checking authorization. Please try again.");
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    const normalizedEmail = authEmail.trim().toLowerCase();
    const { data, error: verifyError } = await supabase.auth.verifyOtp({
      email: normalizedEmail,
      token: otpCode.trim(),
      type: "email",
    });

    if (verifyError || !data.user) {
      setError(verifyError?.message ?? "Invalid or expired OTP code.");
      setLoading(false);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError || !profile) {
      await supabase.auth.signOut();
      setError("Unable to load authorized profile.");
      setLoading(false);
      return;
    }

    if (profile.role === "admin") {
      router.push("/admin/orders");
      router.refresh();
      return;
    }

    if (profile.role === "employee") {
      router.push("/employee/orders");
      router.refresh();
      return;
    }

    await supabase.auth.signOut();
    setError("You are not authorized. Please go back for Buyer Login.");
    setLoading(false);
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-12 relative">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-[420px] bg-surface rounded-lg shadow-sm border border-border p-8 space-y-6">
        <div className="space-y-3 text-center">
          <div className="flex justify-center">
            <Logo variant="full" />
          </div>
          <div className="space-y-1">
            <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
              {mode === "buyer_login" && "Welcome back"}
              {mode === "buyer_register" && "Register as New Buyer"}
              {mode === "authorized_otp" && "Authorized Person Login"}
            </h1>
            <p className="text-sm text-muted">
              {mode === "buyer_login" && "Sign in with your buyer account"}
              {mode === "buyer_register" &&
                "Create a buyer account to submit orders"}
              {mode === "authorized_otp" &&
                "Admin & Employee sign-in via email OTP"}
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-3.5 py-2.5 text-sm text-danger"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-md bg-success-soft border border-success/30 px-3.5 py-2.5 text-sm text-success"
          >
            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{info}</span>
          </div>
        )}

        {/* DEFAULT: BUYER EMAIL + PASSWORD LOGIN */}
        {mode === "buyer_login" && (
          <>
            <form onSubmit={handleBuyerLogin} className="space-y-4">
              <FormField id="email" label="Email" required>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </FormField>

              <FormField id="password" label="Password" required>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                />
              </FormField>

              <Button
                type="submit"
                variant="primary"
                loading={loading}
                className="w-full"
              >
                {loading ? "Signing in..." : "Sign in"}
              </Button>
            </form>

            <div className="pt-4 border-t border-border space-y-2.5">
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={() => switchMode("buyer_register")}
              >
                <UserPlus className="w-4 h-4" />
                Register as New Buyer
              </Button>

              <Button
                type="button"
                variant="ghost"
                className="w-full border border-border"
                onClick={() => switchMode("authorized_otp")}
              >
                <ShieldCheck className="w-4 h-4" />
                Authorized Person Login
              </Button>
            </div>
          </>
        )}

        {/* BUYER REGISTRATION */}
        {mode === "buyer_register" && (
          <>
            {!regOtpSent ? (
              <form onSubmit={handleBuyerRegister} className="space-y-4">
                <FormField id="reg-name" label="Full Name" required>
                  <Input
                    id="reg-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="This name will be used for placing orders"
                  />
                </FormField>

                <FormField id="reg-email" label="Email" required>
                  <Input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </FormField>

                <FormField id="reg-password" label="Password" required>
                  <Input
                    id="reg-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="At least 6 characters"
                  />
                </FormField>

                <FormField
                  id="reg-confirm-password"
                  label="Confirm Password"
                  required
                >
                  <Input
                    id="reg-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                  />
                </FormField>

                <Button
                  type="submit"
                  variant="primary"
                  loading={loading}
                  className="w-full"
                >
                  {loading ? "Sending OTP..." : "Create Account & Send OTP"}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerifyBuyerSignupOtp} className="space-y-4">
                <FormField
                  id="reg-otp"
                  label="Email Verification Code (OTP)"
                  required
                >
                  <Input
                    id="reg-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    value={regOtpCode}
                    onChange={(e) => setRegOtpCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                  />
                </FormField>

                <Button
                  type="submit"
                  variant="primary"
                  loading={loading}
                  className="w-full"
                >
                  {loading ? "Verifying..." : "Verify Email & Continue"}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={loading}
                  className="w-full"
                  onClick={handleResendBuyerOtp}
                >
                  Resend OTP
                </Button>
              </form>
            )}

            <div className="pt-4 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => switchMode("buyer_login")}
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Buyer Login
              </Button>
            </div>
          </>
        )}

        {/* AUTHORIZED PERSON LOGIN (ADMIN / EMPLOYEE OTP) */}
        {mode === "authorized_otp" && (
          <>
            {!otpSent ? (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <FormField id="auth-email" label="Authorized Email" required>
                  <Input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="staff@company.com"
                  />
                </FormField>

                <Button
                  type="submit"
                  variant="primary"
                  loading={loading}
                  className="w-full"
                >
                  <KeyRound className="w-4 h-4" />
                  {loading ? "Checking & Sending OTP..." : "Send OTP"}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <FormField id="auth-otp" label="Verification Code (OTP)" required>
                  <Input
                    id="auth-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                  />
                </FormField>

                <Button
                  type="submit"
                  variant="primary"
                  loading={loading}
                  className="w-full"
                >
                  {loading ? "Verifying..." : "Verify & Sign in"}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={loading}
                  className="w-full"
                  onClick={() => {
                    setOtpSent(false);
                    setOtpCode("");
                    setError(null);
                    setInfo(null);
                  }}
                >
                  Use a different email
                </Button>
              </form>
            )}

            <div className="pt-4 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => switchMode("buyer_login")}
              >
                <ArrowLeft className="w-4 h-4" />
                Go back for Buyer Login
              </Button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
