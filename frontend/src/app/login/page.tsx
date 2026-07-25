"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { KeyRound, Mail, AlertTriangle, ArrowRight } from "lucide-react";

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login({ email, password });
    } catch (err: any) {
      setError(err.message || "Failed to log in. Please check your credentials.");
      setLoading(false);
    }
  };

  const autofill = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("Password@123");
  };

  return (
    <main className="min-h-screen bg-zinc-950 flex flex-col md:flex-row items-center justify-center p-6 relative overflow-hidden">
      {/* Decorative Glows */}
      <div className="absolute top-1/3 left-1/4 w-[350px] h-[350px] bg-emerald-500/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[350px] h-[350px] bg-zinc-800/20 rounded-full blur-[100px] pointer-events-none" />

      {/* Main card */}
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 rounded-2xl border border-zinc-800 bg-zinc-900/25 backdrop-blur-xl overflow-hidden shadow-2xl z-10">
        
        {/* Left Side: Form */}
        <div className="p-8 sm:p-12 flex flex-col justify-center">
          <div className="mb-8">
            <Link href="/" className="inline-flex items-center gap-2 mb-6">
              <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white font-extrabold text-base">
                C
              </div>
              <span className="text-white font-bold tracking-tight text-lg">CampusIQ</span>
            </Link>
            <h2 className="text-2xl font-bold text-white tracking-tight">Welcome back</h2>
            <p className="text-zinc-500 text-xs mt-1">Please enter your details to sign in.</p>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-500/5 border border-red-500/20 flex gap-3 text-red-400 text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-2">Email Address</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  required
                  placeholder="name@college.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 focus:border-emerald-500 focus:outline-none text-sm text-white placeholder-zinc-600 transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-semibold text-zinc-400">Password</label>
                <Link href="/forgot-password" className="text-[10px] text-emerald-400 hover:text-emerald-300 font-semibold transition-colors">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500">
                  <KeyRound className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 focus:border-emerald-500 focus:outline-none text-sm text-white placeholder-zinc-600 transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-emerald-500 text-zinc-950 font-bold hover:bg-emerald-400 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 text-sm shadow-lg shadow-emerald-500/5 mt-6 cursor-pointer"
            >
              {loading ? "Signing in..." : "Sign In"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-zinc-500 text-xs text-center mt-6">
            Don't have an account?{" "}
            <Link href="/signup" className="text-emerald-400 hover:text-emerald-300 font-semibold transition-colors">
              Sign up
            </Link>
          </p>
        </div>

        {/* Right Side: Demo Autofills */}
        <div className="p-8 sm:p-12 border-t md:border-t-0 md:border-l border-zinc-800 bg-zinc-950/40 flex flex-col justify-center">
          <h3 className="text-sm font-bold text-white mb-4">Click to Autofill Sandbox Role</h3>
          <p className="text-xs text-zinc-500 leading-relaxed mb-6 font-light">
            Skip registration. Click any role below to pre-populate with test user credentials.
          </p>
          <div className="space-y-3">
            {[
              { role: "Super Admin", email: "admin@campusiq.edu" },
              { role: "Executive Principal", email: "principal@campusiq.edu" },
              { role: "HOD Computer Science", email: "hod.cs@campusiq.edu" },
              { role: "Faculty Professor", email: "faculty.cs@campusiq.edu" },
              { role: "Active Student", email: "student@campusiq.edu" },
            ].map((d) => (
              <button
                key={d.email}
                type="button"
                onClick={() => autofill(d.email)}
                className="w-full p-3 rounded-xl border border-zinc-800 bg-zinc-900/30 hover:bg-zinc-900/80 hover:border-zinc-700 text-left transition-all flex justify-between items-center group cursor-pointer"
              >
                <div>
                  <div className="text-xs font-bold text-zinc-300 group-hover:text-white transition-colors">{d.role}</div>
                  <code className="text-[10px] text-zinc-600 group-hover:text-emerald-400/80 transition-colors font-mono">{d.email}</code>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
