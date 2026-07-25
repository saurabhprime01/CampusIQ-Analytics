"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell 
} from "recharts";
import { Award, Compass, Users, TrendingUp, Building2, ShieldAlert, GraduationCap, DollarSign } from "lucide-react";

export default function PrincipalDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPrincipalStats() {
      try {
        const data = await api.analytics.collegeOverall();
        setStats(data);
      } catch (e) {
        console.error("Failed to load college-wide metrics", e);
      } finally {
        setLoading(false);
      }
    }
    loadPrincipalStats();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-zinc-900 rounded-lg w-1/3" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-zinc-900 rounded-xl" />
          ))}
        </div>
        <div className="h-96 bg-zinc-900 rounded-xl" />
      </div>
    );
  }

  // Bar colors for charts
  const colors = ["#10b981", "#14b8a6", "#6366f1", "#f59e0b"];

  const deptChartData = stats?.department_rankings || [
    { department_code: "CS", average_cgpa: 7.8 },
    { department_code: "EC", average_cgpa: 7.4 },
    { department_code: "EE", average_cgpa: 7.1 },
    { department_code: "ME", average_cgpa: 6.9 }
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Executive College Overview</h1>
        <p className="text-zinc-500 text-xs mt-0.5">High-level institutional statistics, placement standings, and department standings.</p>
      </div>

      {/* Stats Cards Row */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 backdrop-blur-md">
            <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Total Institutional Enrollment</span>
            <h2 className="text-3xl font-extrabold text-white mt-2">{stats.total_students} <span className="text-xs text-zinc-500 font-normal">Students</span></h2>
            <div className="flex items-center gap-1.5 mt-4 text-[10px] text-zinc-400">
              <Users className="w-3.5 h-3.5 text-emerald-400" />
              <span>Full-time registered undergraduates</span>
            </div>
          </div>

          <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 backdrop-blur-md">
            <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Institutional CGPA Avg</span>
            <h2 className="text-3xl font-extrabold text-white mt-2">{stats.average_cgpa} <span className="text-xs text-zinc-500 font-normal">/ 10.0</span></h2>
            <div className="flex items-center gap-1.5 mt-4 text-[10px] text-zinc-400">
              <Award className="w-3.5 h-3.5 text-emerald-400" />
              <span>Healthy academic threshold standing</span>
            </div>
          </div>

          <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 backdrop-blur-md">
            <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Institutional Attendance</span>
            <h2 className="text-3xl font-extrabold text-emerald-400 mt-2">{stats.overall_attendance}%</h2>
            <div className="flex items-center gap-1.5 mt-4 text-[10px] text-zinc-400">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              <span>Consistent semester participation</span>
            </div>
          </div>

          <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 backdrop-blur-md">
            <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Placement Select Rate</span>
            <h2 className="text-3xl font-extrabold text-white mt-2">{stats.placement_rate}%</h2>
            <div className="flex items-center gap-1.5 mt-4 text-[10px] text-zinc-400 font-medium">
              <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
              <span>Avg Package: {stats.average_package_lpa} LPA</span>
            </div>
          </div>
        </div>
      )}

      {/* Visualizations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Department performance chart */}
        <div className="lg:col-span-2 p-6 rounded-xl border border-zinc-800 bg-zinc-900/10 backdrop-blur-md flex flex-col">
          <h3 className="text-sm font-bold text-white mb-6">Department-wise GPA Rankings</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptChartData}>
                <XAxis dataKey="department_code" stroke="#52525b" fontSize={11} tickLine={false} />
                <YAxis domain={[0, 10]} stroke="#52525b" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a", borderRadius: "8px" }}
                  labelStyle={{ color: "#ffffff", fontWeight: "bold", fontSize: "11px" }}
                  itemStyle={{ color: "#10b981", fontSize: "12px" }}
                />
                <Bar dataKey="average_cgpa" radius={[4, 4, 0, 0]}>
                  {deptChartData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Executive indicators */}
        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/10 backdrop-blur-md flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white mb-6 font-semibold">Institutional Key Indicators</h3>
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <GraduationCap className="w-5 h-5 text-emerald-400" />
                  <div>
                    <h4 className="text-xs font-bold text-white leading-tight">Graduation rate</h4>
                    <span className="text-[10px] text-zinc-500">Completed degree on-schedule</span>
                  </div>
                </div>
                <span className="text-sm font-extrabold text-white">{stats?.graduation_rate || 92.5}%</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <ShieldAlert className="w-5 h-5 text-amber-500" />
                  <div>
                    <h4 className="text-xs font-bold text-white leading-tight">Dropout standing</h4>
                    <span className="text-[10px] text-zinc-500">Withdrawn academic records</span>
                  </div>
                </div>
                <span className="text-sm font-extrabold text-white">{stats?.dropout_rate || 1.2}%</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <DollarSign className="w-5 h-5 text-emerald-400" />
                  <div>
                    <h4 className="text-xs font-bold text-white leading-tight">Highest Package Placement</h4>
                    <span className="text-[10px] text-zinc-500">Premium package recorded</span>
                  </div>
                </div>
                <span className="text-sm font-extrabold text-emerald-400">{stats?.max_package_lpa || 18.0} LPA</span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Department standing table */}
      <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/10 backdrop-blur-md">
        <h3 className="text-sm font-bold text-white mb-6">Department stand rankings</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-500 font-bold uppercase tracking-wider">
                <th className="pb-4">Department</th>
                <th className="pb-4">Department Code</th>
                <th className="pb-4">Average CGPA</th>
                <th className="pb-4">Enrolled Students</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900/60">
              {stats.department_rankings?.map((dept: any, index: number) => (
                <tr key={dept.department_id} className="hover:bg-zinc-900/10 text-zinc-300">
                  <td className="py-4 font-semibold text-white flex items-center gap-3">
                    <Building2 className="w-4 h-4 text-emerald-400" />
                    {dept.department_name}
                  </td>
                  <td className="py-4 font-mono text-zinc-500">
                    {dept.department_code}
                  </td>
                  <td className="py-4 font-bold text-white">
                    {dept.average_cgpa}
                  </td>
                  <td className="py-4 font-medium text-zinc-400">
                    {dept.student_count}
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
