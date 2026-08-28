import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useGoogleLogin } from "@react-oauth/google";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  ShieldCheck
} from "lucide-react";
import { loginUser, googleLoginUser } from "../../api/auth";

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email:
      localStorage.getItem("rememberedEmail") &&
      localStorage.getItem("rememberedEmail") !== "undefined"
        ? localStorage.getItem("rememberedEmail")!
        : "",
    password: "",
  });
  const [rememberMe, setRememberMe] = useState(
    !!(localStorage.getItem("rememberedEmail") && localStorage.getItem("rememberedEmail") !== "undefined")
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Standard Email/Password Form Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await loginUser({
        email: formData.email,
        password: formData.password,
        remember_me: rememberMe,
      });

      const storage = rememberMe ? localStorage : sessionStorage;
      storage.setItem("authToken", res.access);
      storage.setItem("refreshToken", res.refresh);

      if (rememberMe) {
        localStorage.setItem("rememberedEmail", formData.email);
      } else {
        localStorage.removeItem("rememberedEmail");
      }

      navigate("/dashboard");
    } catch (err) {
      // Standard error display without redirecting to verify-email
      const message = err instanceof Error ? err.message : "Failed to log in.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  // Google Login Handler
  const handleGoogleSuccess = async (tokenResponse: { access_token: string }) => {
    setLoading(true);
    setError(null);

    try {
      const res = await googleLoginUser(tokenResponse.access_token);
      const storage = rememberMe ? localStorage : sessionStorage;
      storage.setItem("authToken", res.access);
      storage.setItem("refreshToken", res.refresh);

      navigate("/dashboard");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Google login failed.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = useGoogleLogin({
    onSuccess: handleGoogleSuccess,
    onError: () => setError("Google login was cancelled or failed."),
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans">
      <div className="relative w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl shadow-2xl overflow-hidden">

        {/* Left Branding Panel */}
        <div className="lg:col-span-5 bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-16 -left-16 w-48 h-48 bg-indigo-400/20 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute -bottom-16 -right-16 w-48 h-48 bg-purple-500/20 rounded-full blur-3xl pointer-events-none"></div>

          <div>
            <div className="flex items-center gap-2 mb-8">
              <div className="h-9 w-9 rounded-xl bg-white/10 backdrop-blur border border-white/20 flex items-center justify-center text-white">
                <Sparkles className="w-5 h-5 text-indigo-200" />
              </div>
              <span className="font-semibold text-lg tracking-wide text-white">School Management System.</span>
            </div>

            <h2 className="text-3xl lg:text-4xl font-extrabold text-white leading-tight mb-4">
              Welcome back.
            </h2>
            <p className="text-indigo-100/80 text-sm leading-relaxed mb-6">
              Log in to pick up right where you left off — your tools, insights, and settings are all here.
            </p>
          </div>

          <div className="space-y-3 my-6 lg:my-0">
            {[
              "Your saved workspace, instantly",
              "Bank-grade 256-bit encryption",
              "24/7 Priority support access"
            ].map((text, idx) => (
              <div key={idx} className="flex items-center gap-3 text-xs text-indigo-100/90 font-medium">
                <ShieldCheck className="w-4 h-4 text-indigo-300 shrink-0" />
                <span>{text}</span>
              </div>
            ))}
          </div>

          <div className="pt-6 border-t border-white/10 text-xs text-indigo-200/70">
            © 2026 Acme Inc. All rights reserved.
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Log in to your account
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Enter your credentials below to continue.
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3.5 bg-red-500/10 border border-red-500/50 text-red-400 text-xs rounded-xl">
              {error}
            </div>
          )}

          {/* Google Login Button */}
          <button
            type="button"
            onClick={() => loginWithGoogle()}
            disabled={loading}
            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium py-2.5 px-4 rounded-xl flex items-center justify-center gap-3 transition-all duration-200 mb-5 active:scale-[0.99] disabled:opacity-50"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span className="text-sm">Continue with Google</span>
          </button>

          {/* Divider */}
          <div className="relative flex items-center justify-center my-4">
            <div className="border-t border-slate-800 w-full"></div>
            <span className="bg-slate-900/80 px-3 text-xs text-slate-500 uppercase tracking-wider absolute">
              or
            </span>
          </div>

          {/* Standard Login Form */}
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  name="email"
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full bg-slate-800/80 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/80 focus:border-indigo-500 transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Password
                </label>
                <Link to="/auth/forgot-password" className="text-xs text-indigo-400 hover:text-indigo-300 hover:underline transition-colors">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="••••••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  className="w-full bg-slate-800/80 border border-slate-700/80 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/80 focus:border-indigo-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded accent-indigo-500 bg-slate-800 border-slate-700"
              />
              <span className="text-xs text-slate-400">Remember me on this device</span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3 px-4 rounded-xl shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 group transition-all duration-200 active:scale-[0.99] disabled:opacity-50"
            >
              <span>{loading ? "Logging in..." : "Log In"}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </form>

          <p className="text-center text-xs text-slate-400 mt-6">
            Don't have an account?{" "}
            <Link to="/auth/register" className="text-indigo-400 font-semibold hover:text-indigo-300 hover:underline transition-colors">
              Sign up instead
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}