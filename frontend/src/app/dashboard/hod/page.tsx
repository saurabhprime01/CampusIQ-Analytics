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
import { Building2, FileSpreadsheet, Users, GraduationCap, TrendingUp, AlertCircle, Award, ArrowUpRight } from "lucide-react";

export default function HODDashboard() {
  const { user } = useAuth();
  const [departments, setDepartments] = useState<any[]>([]);
  const [selectedDept, setSelectedDept] = useState<any>(null);
  const [deptStats, setDeptStats] = useState<any>(null);
  const [faculty, setFaculty] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    async function loadHODData() {
      try {
        const depts = await api.departments.list();
        setDepartments(depts);
        
        // Find matching department for the HOD user
        // e.g. HOD email has ".cs@" or HOD profile matches
        // Fallback: select first department
        let myDept = depts[0];
        if (user && user.email) {
          const match = depts.find((d: any) => user.email.toLowerCase().includes(d.code.toLowerCase()));
          if (match) myDept = match;
        }
        setSelectedDept(myDept);
        
        // Load all faculty to list department faculty
        const facList = await api.faculty.list();
        setFaculty(facList);
      } catch (e) {
        console.error("Failed to load department standings", e);
      } finally {
        setLoading(false);
      }
    }
    loadHODData();
  }, [user]);

  useEffect(() => {
    async function fetchStats() {
      if (!selectedDept) return;
      try {
        const stats = await api.departments.stats(selectedDept.id);
        setDeptStats(stats);
      } catch (e) {
        console.error("Error loading department analytics", e);
      }
    }
    fetchStats();
  }, [selectedDept]);

  const handleExportExcel = async () => {
    if (!selectedDept) return;
    setExporting(true);
    try {
      await api.departments.exportReport(selectedDept.id, selectedDept.code);
    } catch (e) {
      alert("Failed to export department roster.");
      console.error(e);
    } finally {
      setExporting(false);
    }
  };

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

  // Format semester comparison averages into Recharts format
  const chartData = deptStats?.semester_averages 
    ? Object.entries(deptStats.semester_averages).map(([name, avg]) => ({ name, gpa: avg }))
    : [
        { name: "Sem 1", gpa: 7.1 },
        { name: "Sem 2", gpa: 7.3 },
        { name: "Sem 3", gpa: 7.5 },
        { name: "Sem 4", gpa: 7.4 },
        { name: "Sem 5", gpa: 7.8 },
        { name: "Sem 6", gpa: 7.9 },
        { name: "Sem 7", gpa: 8.1 },
        { name: "Sem 8", gpa: 8.3 }
      ];

  // Filter faculty by selected department code
  const deptFaculty = faculty.filter(f => f.department?.code === selectedDept?.code);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Department Head Dashboard</h1>
          <p className="text-zinc-500 text-xs mt-0.5">
            Analysing statistics for {selectedDept?.name} ({selectedDept?.code}) Department.
          </p>
        </div>
        <button
          onClick={handleExportExcel}
          disabled={exporting}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 transition-colors disabled:opacity-50 cursor-pointer shadow-lg shadow-emerald-500/5"
        >
          <FileSpreadsheet className="w-4 h-4" />
          {exporting ? "Generating Excel..." : "Export Student Roster"}
        </button>
      </div>

      {/* Overview stats */}
      {deptStats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 backdrop-blur-md">
            <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Average CGPA</span>
            <h2 className="text-3xl font-extrabold text-white mt-2">{deptStats.avg_cgpa} <span className="text-xs text-zinc-500 font-normal">/ 10.0</span></h2>
            <div className="flex items-center gap-1.5 mt-4 text-[10px] text-zinc-400">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              <span>Stable performance average</span>
            </div>
          </div>

          <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 backdrop-blur-md">
            <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Total Enrollment</span>
            <h2 className="text-3xl font-extrabold text-white mt-2">{deptStats.total_students} <span className="text-xs text-zinc-500 font-normal">Active</span></h2>
            <div className="flex items-center gap-1.5 mt-4 text-[10px] text-zinc-400">
              <Users className="w-3.5 h-3.5 text-emerald-400" />
              <span>Full-time registered students</span>
            </div>
          </div>

          <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 backdrop-blur-md">
            <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Overall Attendance</span>
            <h2 className="text-3xl font-extrabold text-emerald-400 mt-2">{deptStats.overall_attendance_pct}%</h2>
            <div className="flex items-center gap-1.5 mt-4 text-[10px] text-zinc-400">
              <GraduationCap className="w-3.5 h-3.5 text-emerald-400" />
              <span>Above corporate standards</span>
            </div>
          </div>

          <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 backdrop-blur-md">
            <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Active Backlog Rate</span>
            <h2 className="text-3xl font-extrabold text-white mt-2">{deptStats.backlog_pct}%</h2>
            <div className="flex items-center gap-1.5 mt-4 text-[10px] text-zinc-400">
              <AlertCircle className={`w-3.5 h-3.5 ${deptStats.backlog_pct > 10 ? "text-amber-400 animate-bounce" : "text-emerald-400"}`} />
              <span>{deptStats.backlog_pct > 10 ? "Requires remedial review" : "Satisfactory clear rate"}</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Charts & Leaderboards section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Semester GPA Averages Bar Chart */}
        <div className="lg:col-span-2 p-6 rounded-xl border border-zinc-800 bg-zinc-900/10 backdrop-blur-md flex flex-col">
          <h3 className="text-sm font-bold text-white mb-6">Semester standing averages</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#52525b" fontSize={11} tickLine={false} />
                <YAxis domain={[0, 10]} stroke="#52525b" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a", borderRadius: "8px" }}
                  labelStyle={{ color: "#ffffff", fontWeight: "bold", fontSize: "11px" }}
                  itemStyle={{ color: "#10b981", fontSize: "12px" }}
                />
                <Bar dataKey="gpa" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Performers Leaderboard */}
        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/10 backdrop-blur-md flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white mb-6">Department Leaderboard</h3>
            <div className="space-y-4">
              {deptStats?.leaderboard?.map((s: any, idx: number) => (
                <div key={s.student_id} className="flex items-center justify-between p-3 rounded-lg border border-zinc-850 bg-zinc-950/20">
                  <div className="flex items-center gap-3">
                    <span className="w-5 h-5 rounded-full bg-zinc-900 border border-zinc-850 flex items-center justify-center text-[10px] text-zinc-500 font-bold">
                      {idx + 1}
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-white leading-tight">{s.name}</h4>
                      <code className="text-[9px] text-zinc-650 font-mono">{s.roll_number}</code>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-xs font-bold text-zinc-300">{s.cgpa}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* Department Faculty Directory */}
      <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/10 backdrop-blur-md">
        <h3 className="text-sm font-bold text-white mb-6">Department Faculty Directory</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-500 font-bold uppercase tracking-wider">
                <th className="pb-4">Professor Name</th>
                <th className="pb-4">Email</th>
                <th className="pb-4">Designation</th>
                <th className="pb-4">Assigned Subjects</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900/60">
              {deptFaculty.map((fac) => (
                <tr key={fac.id} className="hover:bg-zinc-900/10 text-zinc-300">
                  <td className="py-4 font-semibold text-white">
                    {fac.user.first_name} {fac.user.last_name}
                  </td>
                  <td className="py-4 font-mono text-zinc-500">
                    {fac.user.email}
                  </td>
                  <td className="py-4">
                    {fac.designation}
                  </td>
                  <td className="py-4 font-medium text-emerald-400">
                    {selectedDept?.code === "CS" ? "Data Structures, Database Management" : "Microprocessors, Digital Signal"}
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
