"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { ArrowRight, Brain, BarChart3, Database, ShieldAlert, Award, FileSpreadsheet } from "lucide-react";

export default function Home() {
  const { user } = useAuth();

  const demoAccounts = [
    { role: "Super Admin", email: "admin@campusiq.edu", desc: "Data cleaning, file imports, CRUD tools." },
    { role: "Principal", email: "principal@campusiq.edu", desc: "Executive averages, rankings, placement stats." },
    { role: "Dean", email: "dean@campusiq.edu", desc: "College-wide indicators, dropouts rates." },
    { role: "HOD CS", email: "hod.cs@campusiq.edu", desc: "Department comparison, faculty pass rates." },
    { role: "Faculty CS", email: "faculty.cs@campusiq.edu", desc: "Class attendance logs, record exam marks." },
    { role: "Student", email: "student@campusiq.edu", desc: "Scorecard, CGPA predictions, AI feedback." },
    { role: "Parent", email: "parent@campusiq.edu", desc: "Attendance updates, grades tracker." }
  ];

  return (
    <main className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center relative overflow-hidden px-6 py-20">
      {/* Background Decorative Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-[250px] h-[250px] bg-zinc-800/20 rounded-full blur-[80px] pointer-events-none" />

      {/* Container */}
      <div className="max-w-5xl w-full z-10 text-center space-y-12">
        {/* Logo Icon */}
        <div className="flex justify-center">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500 flex items-center justify-center text-white font-extrabold text-3xl shadow-lg shadow-emerald-500/10">
            C
          </div>
        </div>

        {/* Title */}
        <div className="space-y-4">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-zinc-900 border border-zinc-800 text-emerald-400 tracking-wider uppercase">
            CampusIQ v1.0 • Live Sandbox
          </span>
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white max-w-3xl mx-auto leading-[1.15]">
            AI College Performance <br className="hidden md:inline"/>
            <span className="bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500 bg-clip-text text-transparent">
              Analytics Platform
            </span>
          </h1>
          <p className="text-zinc-400 max-w-xl mx-auto text-base md:text-lg font-light leading-relaxed">
            Predict student failures, project future CGPA, analyze departmental standings, and ingest CSV files with automated cleaning.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          {user ? (
            <Link
              href="/dashboard"
              className="px-8 py-3.5 rounded-xl font-bold bg-emerald-500 text-zinc-950 hover:bg-emerald-400 transition-colors flex items-center gap-2 group shadow-lg shadow-emerald-500/5 text-sm"
            >
              Enter Dashboard
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="px-8 py-3.5 rounded-xl font-bold bg-emerald-500 text-zinc-950 hover:bg-emerald-400 transition-colors flex items-center gap-2 group shadow-lg shadow-emerald-500/5 text-sm w-full sm:w-auto justify-center"
              >
                Log In to Platform
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <Link
                href="/signup"
                className="px-8 py-3.5 rounded-xl font-bold bg-zinc-900 text-zinc-200 border border-zinc-800 hover:bg-zinc-800/80 hover:text-white transition-all text-sm w-full sm:w-auto justify-center"
              >
                Create Account
              </Link>
            </>
          )}
        </div>

        {/* Platform Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto text-left pt-6">
          <div className="p-6 rounded-xl bg-zinc-900/40 border border-zinc-800/60 backdrop-blur-md">
            <Brain className="w-8 h-8 text-emerald-400 mb-4" />
            <h3 className="text-white font-bold text-base mb-2">Predictive AI Models</h3>
            <p className="text-zinc-400 text-sm font-light leading-relaxed">
              Scikit-learn random forests predict at-risk students, attendance metrics, and placement readiness index based on real-time assessments.
            </p>
          </div>
          <div className="p-6 rounded-xl bg-zinc-900/40 border border-zinc-800/60 backdrop-blur-md">
            <BarChart3 className="w-8 h-8 text-emerald-400 mb-4" />
            <h3 className="text-white font-bold text-base mb-2">Multi-Role Dashboards</h3>
            <p className="text-zinc-400 text-sm font-light leading-relaxed">
              Tailored workspaces for Principal, Dean, HOD, Faculty, Student, and Parent. Each dashboard shows distinct indicators and operations.
            </p>
          </div>
          <div className="p-6 rounded-xl bg-zinc-900/40 border border-zinc-800/60 backdrop-blur-md">
            <Database className="w-8 h-8 text-emerald-400 mb-4" />
            <h3 className="text-white font-bold text-base mb-2">Cleansing Importer</h3>
            <p className="text-zinc-400 text-sm font-light leading-relaxed">
              Upload CSV / Excel spreadsheets. The Pandas pipeline clears duplicate records, normalizes raw scoring, and automatically maps letter grades.
            </p>
          </div>
        </div>

        {/* Evaluation Sandbox Accounts */}
        <div className="max-w-4xl mx-auto border border-zinc-800 rounded-2xl bg-zinc-900/20 backdrop-blur-lg overflow-hidden text-left shadow-2xl">
          <div className="p-6 border-b border-zinc-800 bg-zinc-900/40 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Evaluation Sandbox Accounts</h2>
              <p className="text-xs text-zinc-500 mt-0.5">Use these pre-seeded accounts to experience role-based permission routing.</p>
            </div>
            <div className="text-xs text-zinc-400 font-mono bg-zinc-800 px-3 py-1.5 rounded-lg border border-zinc-700">
              Password: <span className="text-emerald-400 font-semibold">Password@123</span>
            </div>
          </div>
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {demoAccounts.map((acct) => (
              <div key={acct.email} className="p-4 rounded-xl border border-zinc-800/50 bg-zinc-950/40">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs font-bold text-white">{acct.role}</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                </div>
                <code className="text-xs text-emerald-400/90 font-mono block mb-2">{acct.email}</code>
                <p className="text-[11px] text-zinc-500 font-light leading-relaxed">{acct.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
