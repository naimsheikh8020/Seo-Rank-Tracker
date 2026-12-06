
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  Loader2,
  ChartNoAxesColumnIcon,
  User2Icon,
  ArrowLeft,
  KeyRound,
} from "lucide-react";
import axios from "axios";

import useLogin from "../hooks/auth/use-login";
import useRegister from "../hooks/auth/use-register";
import useForgotPassword from "../hooks/auth/use-forgot-password";
import useResetPassword from "../hooks/auth/use-reset-password";

type AuthMode = "login" | "register" | "forgot" | "reset";

interface LoginProps {
  state: string;
}

export default function Login({ state }: LoginProps) {
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>(
    state === "register" ? "register" : "login"
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loginMutation = useLogin();
  const registerMutation = useRegister();
  const forgotMutation = useForgotPassword();
  const resetMutation = useResetPassword();

  const loading =
    loginMutation.isPending ||
    registerMutation.isPending ||
    forgotMutation.isPending ||
    resetMutation.isPending;

  const clearMessages = () => {
    setErrorMessage("");
    setSuccessMessage("");
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    clearMessages();

    try {
      if (mode === "login") {
        await loginMutation.mutateAsync({ email, password });
        navigate("/dashboard", { replace: true });
        return;
      }

      if (mode === "register") {
        await registerMutation.mutateAsync({
          name,
          email,
          password,
        });
        navigate("/dashboard", { replace: true });
        return;
      }

      if (mode === "forgot") {
        await forgotMutation.mutateAsync({ email });

        setMode("reset");
        setSuccessMessage(
          "If an account exists with this email, a verification code has been sent."
        );
        return;
      }

      if (mode === "reset") {
        await resetMutation.mutateAsync({
          email,
          otp,
          password,
        });

        setMode("login");
        setOtp("");
        setPassword("");

        setSuccessMessage(
          "Your password has been reset successfully. Please sign in."
        );
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setErrorMessage(
          error.response?.data?.message ||
            "Something went wrong. Please try again."
        );
      } else {
        setErrorMessage("Something went wrong. Please try again.");
      }
    }
  };

  const changeMode = (newMode: AuthMode) => {
    setMode(newMode);
    clearMessages();
    setOtp("");
    setPassword("");
  };

  const renderTitle = () => {
    switch (mode) {
      case "login":
        return "Welcome back";
      case "register":
        return "Create your account";
      case "forgot":
        return "Forgot your password?";
      case "reset":
        return "Reset your password";
    }
  };

  const renderDescription = () => {
    switch (mode) {
      case "login":
        return "Sign in to your Rank Pilot account";
      case "register":
        return "Create an account to get started";
      case "forgot":
        return "Enter your email address to receive a verification code.";
      case "reset":
        return "Enter the 6-digit code sent to your email and choose a new password.";
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">

        {/* Logo */}
        <div className="text-center mb-8">
          <Link
            to="/"
            className="flex items-center justify-center gap-2 mb-10"
          >
            <ChartNoAxesColumnIcon />
            <span className="text-xl tracking-tight text-foreground">
              Rank Pilot
            </span>
          </Link>
        </div>

        {/* Form card */}
        <div className="bg-card border border-border rounded-2xl p-8">

          {(mode === "forgot" || mode === "reset") && (
            <button
              type="button"
              onClick={() =>
                changeMode(mode === "reset" ? "forgot" : "login")
              }
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-5"
            >
              <ArrowLeft size={16} />
              {mode === "reset" ? "Change email" : "Back to login"}
            </button>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Heading */}
            <div className="text-center py-3">
              <div className="flex justify-center mb-4">
                {mode === "reset" ? (
                  <KeyRound size={30} className="text-primary" />
                ) : mode === "forgot" ? (
                  <Mail size={30} className="text-primary" />
                ) : (
                  <Lock size={30} className="text-primary" />
                )}
              </div>

              <h1 className="text-2xl text-foreground">
                {renderTitle()}
              </h1>

              <p className="text-muted-foreground text-sm mt-2">
                {renderDescription()}
              </p>
            </div>

            {/* Name */}
            {mode === "register" && (
              <label>
                <div className="text-sm text-foreground mb-1.5">
                  Name
                </div>

                <div className="relative">
                  <User2Icon
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                  />

                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    autoComplete="name"
                    className="w-full pl-11 pr-4 py-3 rounded-lg bg-muted/60 border border-border text-foreground outline-none focus:border-primary/50 text-sm"
                  />
                </div>
              </label>
            )}

            {/* Email */}
            {(mode === "login" ||
              mode === "register" ||
              mode === "forgot" ||
              mode === "reset") && (
              <label>
                <div className="text-sm text-foreground mb-1.5">
                  Email
                </div>

                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                  />

                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    readOnly={mode === "reset"}
                    className="w-full pl-11 pr-4 py-3 rounded-lg bg-muted/60 border border-border text-foreground outline-none focus:border-primary/50 text-sm read-only:opacity-70"
                  />
                </div>
              </label>
            )}

            {/* OTP */}
            {mode === "reset" && (
              <label>
                <div className="text-sm text-foreground mb-1.5">
                  Verification code
                </div>

                <div className="relative">
                  <KeyRound
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                  />

                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="Enter 6-digit code"
                    autoComplete="one-time-code"
                    className="w-full pl-11 pr-4 py-3 rounded-lg bg-muted/60 border border-border text-foreground outline-none focus:border-primary/50 text-sm tracking-widest"
                  />
                </div>
              </label>
            )}

            {/* Password */}
            {(mode === "login" ||
              mode === "register" ||
              mode === "reset") && (
              <label>
                <div className="text-sm text-foreground mb-1.5">
                  {mode === "reset" ? "New password" : "Password"}
                </div>

                <div className="relative">
                  <Lock
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                  />

                  <input
                    type="password"
                    required
                    minLength={8}
                    maxLength={100}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === "reset"
                        ? "Enter your new password"
                        : "Enter your password"
                    }
                    autoComplete={
                      mode === "login"
                        ? "current-password"
                        : "new-password"
                    }
                    className="w-full pl-11 pr-4 py-3 rounded-lg bg-muted/60 border border-border text-foreground outline-none focus:border-primary/50 text-sm"
                  />
                </div>
              </label>
            )}

            {/* Forgot password link */}
            {mode === "login" && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => changeMode("forgot")}
                  className="text-sm text-primary hover:underline"
                >
                  Forgot password?
                </button>
              </div>
            )}

            {/* Error message */}
            {errorMessage && (
              <p className="text-sm text-red-500" role="alert">
                {errorMessage}
              </p>
            )}

            {/* Success message */}
            {successMessage && (
              <p className="text-sm text-green-600" role="status">
                {successMessage}
              </p>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 mt-5 rounded-lg bg-primary text-sm text-primary-foreground flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50"
              style={{ color: "var(--background)" }}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Please wait...
                </>
              ) : mode === "login" ? (
                "Sign In"
              ) : mode === "register" ? (
                "Create Account"
              ) : mode === "forgot" ? (
                "Send Verification Code"
              ) : (
                "Reset Password"
              )}
            </button>
          </form>

          {/* Resend / return options */}
          {mode === "reset" && (
            <div className="text-center mt-5">
              <button
                type="button"
                disabled={forgotMutation.isPending}
                onClick={async () => {
                  clearMessages();

                  try {
                    await forgotMutation.mutateAsync({ email });

                    setSuccessMessage(
                      "If an account exists, a new verification code has been sent."
                    );
                    setOtp("");
                  } catch (error) {
                    if (axios.isAxiosError(error)) {
                      setErrorMessage(
                        error.response?.data?.message ||
                          "Unable to send a new code."
                      );
                    } else {
                      setErrorMessage("Unable to send a new code.");
                    }
                  }
                }}
                className="text-sm text-primary hover:underline disabled:opacity-50"
              >
                Resend verification code
              </button>
            </div>
          )}
        </div>

        {/* Login / Register toggle */}
        {(mode === "login" || mode === "register") && (
          <p className="text-center text-sm text-muted-foreground mt-6">
            {mode === "login"
              ? "Don't have an account?"
              : "Already have an account?"}

            <button
              type="button"
              onClick={() =>
                changeMode(mode === "login" ? "register" : "login")
              }
              className="text-primary hover:underline font-medium pl-1"
            >
              {mode === "login" ? "Sign up" : "Sign in"}
            </button>
          </p>
        )}

        {mode === "forgot" && (
          <p className="text-center text-sm text-muted-foreground mt-6">
            Remember your password?{" "}
            <button
              type="button"
              onClick={() => changeMode("login")}
              className="text-primary hover:underline font-medium"
            >
              Sign in
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
