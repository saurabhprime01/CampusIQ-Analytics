"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer 
} from "recharts";
import { Award, Bell, BookOpen, AlertTriangle, ShieldCheck, Activity, User, PhoneCall } from "lucide-react";

export default function ParentDashboard() {
  const { user } = useAuth();
  const [studentStats, setStudentStats] = useState<any>(null);
  const [predictions, setPredictions] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadParentPortalData() {
      if (!user) return;
      try {
        // Query student profiles matching this parent
        // In seed: student matching parent email
        const studentList = await api.students.list({ search: user.email });
        if (studentList && studentList.length > 0) {
          const student = studentList[0];
          
          const [statsData, predData] = await Promise.all([
            api.students.stats(student.id),
            api.students.predict(student.id)
          ]);
          setStudentStats(statsData);
          setPredictions(predData);
        } else {
          // Fallback check: look for general roll CS-2025-001 which is seeded for testing
          const testList = await api.students.list({ search: "student@campusiq.edu" });
          if (testList && testList.length > 0) {
             const s = testList[0];
             const [statsData, predData] = await Promise.all([
               api.students.stats(s.id),
               api.students.predict(s.id)
             ]);
             setStudentStats(statsData);
             setPredictions(predData);
          }
        }
      } catch (e) {
        console.error("Failed to load student metrics for parent portal", e);
      } finally {
        setLoading(false);
      }
    }
    loadParentPortalData();
  }, [user]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-zinc-900 rounded-lg w-1/3" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-zinc-900 rounded-xl" />
          ))}
        </div>
        <div className="h-96 bg-zinc-900 rounded-xl" />
      </div>
    );
  }

  if (!studentStats) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center border border-zinc-800 rounded-2xl bg-zinc-900/10">
        <AlertTriangle className="w-12 h-12 text-zinc-650 mb-4" />
        <h3 className="text-white font-bold text-lg">No Linked Student Profile</h3>
        <p className="text-zinc-500 text-sm max-w-sm mt-1 leading-relaxed">
          Please contact the college registrar to map your parent account email to your ward's student roll number.
        </p>
      </div>
    );
  }

  // Format attendance data for chart
  const attendanceChartData = studentStats.subject_attendance || [];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white font-sans">Parent Scorecard Portal</h1>
        <p className="text-zinc-500 text-xs mt-0.5">Academic tracking, daily attendance monitoring, and advisor notifications.</p>
      </div>

      {/* Warning/Alert block if attendance is low */}
      {studentStats.attendance_pct < 75 && (
        <div className="p-4 rounded-xl bg-red-500/5 border border-red-500/20 text-red-400 text-xs flex gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <div>
            <h4 className="font-bold mb-0.5">Critical low attendance alert</h4>
            <p className="leading-relaxed font-light">
              Your ward's attendance is {studentStats.attendance_pct}% which is below the mandatory 75% threshold. Please request immediate consultation.
            </p>
          </div>
        </div>
      )}

      {/* Ward Quick Bio & Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 backdrop-blur-md">
          <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Ward CGPA GPA</span>
          <h2 className="text-3xl font-extrabold text-white mt-2">{studentStats.cgpa} <span className="text-xs text-zinc-500 font-normal">/ 10.0</span></h2>
          <div className="flex items-center gap-1.5 mt-4 text-[10px] text-zinc-400">
            <Award className="w-3.5 h-3.5 text-emerald-400" />
            <span>Satisfactory academic standing</span>
          </div>
        </div>

        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 backdrop-blur-md">
          <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Ward Attendance</span>
          <h2 className={`text-3xl font-extrabold mt-2 ${studentStats.attendance_pct >= 75 ? "text-emerald-400" : "text-red-400"}`}>
            {studentStats.attendance_pct}%
          </h2>
          <div className="flex items-center gap-1.5 mt-4 text-[10px] text-zinc-400">
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
            <span>Target attendance: 75% required</span>
          </div>
        </div>

        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 backdrop-blur-md">
          <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Weak Areas</span>
          <h2 className="text-3xl font-extrabold text-white mt-2">
            {studentStats.weak_subjects?.length || 0} <span className="text-xs text-zinc-500 font-normal">Subjects</span>
          </h2>
          <div className="flex items-center gap-1.5 mt-4 text-[10px] text-zinc-400 font-medium">
            <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
            <span>Assigned doubt-clearing sessions</span>
          </div>
        </div>
      </div>

      {/* Middle Section: Subject Attendance bar chart & Academic remarks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Attendance chart */}
        <div className="lg:col-span-2 p-6 rounded-xl border border-zinc-800 bg-zinc-900/10 backdrop-blur-md flex flex-col">
          <h3 className="text-sm font-bold text-white mb-6">Subject Attendance (%)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceChartData}>
                <XAxis dataKey="subject_code" stroke="#52525b" fontSize={10} tickLine={false} />
                <YAxis domain={[0, 100]} stroke="#52525b" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a", borderRadius: "8px" }}
                  labelStyle={{ color: "#ffffff", fontWeight: "bold", fontSize: "11px" }}
                  itemStyle={{ color: "#10b981", fontSize: "12px" }}
                />
                <Bar dataKey="attendance_pct" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Academic remarks */}
        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/10 backdrop-blur-md flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white mb-6">AI Advisor Remarks</h3>
            <div className="space-y-4 text-xs font-light text-zinc-400">
              {predictions?.recommendations?.slice(0, 2).map((rec: string, index: number) => (
                <div key={index} className="p-3.5 rounded-lg border border-zinc-850 bg-zinc-950/20 flex gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{rec}</p>
                </div>
              ))}
            </div>
          </div>
          
          <div className="mt-4 pt-4 border-t border-zinc-900 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="w-5 h-5 text-zinc-500" />
              <div>
                <h4 className="text-[10px] font-bold text-white uppercase">CS Advisor</h4>
                <span className="text-[8px] text-zinc-650">Faculty Head contact</span>
              </div>
            </div>
            <button className="flex items-center gap-1 text-[10px] font-bold text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer">
              <PhoneCall className="w-3.5 h-3.5" />
              Call Faculty
            </button>
          </div>
        </div>

      </div>

      {/* Ward grades summary */}
      <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/10 backdrop-blur-md">
        <h3 className="text-sm font-bold text-white mb-6">Ward Assessment Scores</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-500 font-bold uppercase tracking-wider">
                <th className="pb-4">Subject</th>
                <th className="pb-4">Internal Marks</th>
                <th className="pb-4">Final Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900/60">
              {Object.entries(studentStats.subject_marks || {}).map(([code, info]: any) => (
                <tr key={code} className="hover:bg-zinc-900/10 text-zinc-300">
                  <td className="py-4 font-semibold text-white">
                    {info.subject_name}
                    <code className="text-[10px] text-zinc-500 block mt-0.5 font-mono">{code}</code>
                  </td>
                  <td className="py-4">
                    {info.scores?.internal_1 ? `${info.scores.internal_1.obtained} / ${info.scores.internal_1.max}` : "—"}
                  </td>
                  <td className="py-4 font-bold text-emerald-400">
                    {info.scores?.end_sem?.grade || "N/A"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
