"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  Radar 
} from "recharts";
import { Brain, FileText, Calendar, ShieldAlert, Award, Compass, ChevronRight, Activity } from "lucide-react";

export default function StudentDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [predictions, setPredictions] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    async function fetchData() {
      if (!user) return;
      try {
        // Search student matching logged-in user email
        const studentList = await api.students.list({ search: user.email });
        if (studentList && studentList.length > 0) {
          const studentId = studentList[0].id;
          
          const [statsData, predData] = await Promise.all([
            api.students.stats(studentId),
            api.students.predict(studentId)
          ]);
          
          setStats(statsData);
          setPredictions(predData);
        }
      } catch (e) {
        console.error("Error fetching student metrics", e);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [user]);

  const handleDownloadReport = async () => {
    if (!user || !stats) return;
    setDownloading(true);
    try {
      const studentList = await api.students.list({ search: user.email });
      if (studentList && studentList.length > 0) {
        const student = studentList[0];
        await api.students.downloadReportCard(student.id, student.roll_number);
      }
    } catch (e) {
      alert("Failed to download PDF scorecard.");
      console.error(e);
    } finally {
      setDownloading(false);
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-80 bg-zinc-900 rounded-xl" />
          <div className="h-80 bg-zinc-900 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center border border-zinc-800 rounded-2xl bg-zinc-900/10">
        <ShieldAlert className="w-12 h-12 text-zinc-600 mb-4" />
        <h3 className="text-white font-bold text-lg">No Academic Record Found</h3>
        <p className="text-zinc-500 text-sm max-w-sm mt-1 leading-relaxed">
          Please contact the administrator or your HOD to verify your profile enrollment.
        </p>
      </div>
    );
  }

  // Map marks into radar chart data format
  const radarData = Object.entries(stats.subject_marks || {}).map(([code, data]: any) => {
    const endSem = data.scores?.end_sem?.obtained || 0;
    const maxSem = data.scores?.end_sem?.max || 100;
    const scorePct = maxSem > 0 ? (endSem / maxSem) * 100 : 0;
    return {
      subject: code,
      score: Math.round(scorePct)
    };
  });

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Dashboard Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Student Academic Workspace</h1>
          <p className="text-zinc-500 text-xs mt-0.5">Real-time analysis, predictive analytics, and advisor recommendations.</p>
        </div>
        <button
          onClick={handleDownloadReport}
          disabled={downloading}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 transition-colors disabled:opacity-50 cursor-pointer shadow-lg shadow-emerald-500/5"
        >
          <FileText className="w-4 h-4" />
          {downloading ? "Generating PDF..." : "Download PDF Scorecard"}
        </button>
      </div>

      {/* Stats Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* CGPA */}
        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 backdrop-blur-md relative overflow-hidden">
          <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Cumulative CGPA</span>
          <h2 className="text-3xl font-extrabold text-white mt-2">{stats.cgpa} <span className="text-xs text-zinc-500 font-medium">/ 10.0</span></h2>
          <div className="flex items-center gap-1.5 mt-4 text-[10px] text-zinc-400">
            <Award className="w-3.5 h-3.5 text-emerald-400" />
            <span>Top 15% of your class standing</span>
          </div>
        </div>

        {/* Attendance */}
        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 backdrop-blur-md">
          <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Overall Attendance</span>
          <h2 className={`text-3xl font-extrabold mt-2 ${stats.attendance_pct >= 75 ? "text-white" : "text-red-400 animate-pulse"}`}>
            {stats.attendance_pct}%
          </h2>
          <div className="flex items-center gap-1.5 mt-4 text-[10px] text-zinc-400">
            <Activity className={`w-3.5 h-3.5 ${stats.attendance_pct >= 75 ? "text-emerald-400" : "text-red-400"}`} />
            <span>{stats.attendance_pct >= 75 ? "Satisfies college requirements" : "Critical: Attend classes immediately"}</span>
          </div>
        </div>

        {/* Total Credits */}
        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 backdrop-blur-md">
          <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Completed Credits</span>
          <h2 className="text-3xl font-extrabold text-white mt-2">{stats.total_credits} <span className="text-xs text-zinc-500 font-medium">Credits</span></h2>
          <div className="flex items-center gap-1.5 mt-4 text-[10px] text-zinc-400 font-medium">
            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
            <span>Current Sem {user?.first_name ? "3" : "1"} Syllabus</span>
          </div>
        </div>

        {/* Weak Subjects Count */}
        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 backdrop-blur-md">
          <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Weak Areas</span>
          <h2 className="text-3xl font-extrabold text-white mt-2">
            {stats.weak_subjects?.length || 0} <span className="text-xs text-zinc-500 font-medium">Subjects</span>
          </h2>
          <div className="flex items-center gap-1.5 mt-4 text-[10px] text-zinc-400">
            <ShieldAlert className={`w-3.5 h-3.5 ${stats.weak_subjects?.length > 0 ? "text-amber-400 animate-bounce" : "text-emerald-400"}`} />
            <span>{stats.weak_subjects?.length > 0 ? "Doubts resolutions advised" : "Clear: Satisfactory standing"}</span>
          </div>
        </div>
      </div>

      {/* Analytics Visualization Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CGPA Trend Chart */}
        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/10 backdrop-blur-md flex flex-col">
          <h3 className="text-sm font-bold text-white mb-6">CGPA Academic Trend</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.performance_trend}>
                <defs>
                  <linearGradient id="gpaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="semester" stroke="#52525b" fontSize={11} tickLine={false} />
                <YAxis domain={[0, 10]} stroke="#52525b" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a", borderRadius: "8px" }}
                  labelStyle={{ color: "#ffffff", fontWeight: "bold", fontSize: "11px" }}
                  itemStyle={{ color: "#10b981", fontSize: "12px" }}
                />
                <Area type="monotone" dataKey="gpa" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#gpaGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Subject wise Marks Radar Chart */}
        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/10 backdrop-blur-md flex flex-col items-center">
          <h3 className="text-sm font-bold text-white mb-6 self-start">Subject-wise Academic Standing (%)</h3>
          <div className="h-64 w-full">
            {radarData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                  <PolarGrid stroke="#27272a" />
                  <PolarAngleAxis dataKey="subject" stroke="#a1a1aa" fontSize={10} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#52525b" fontSize={9} />
                  <Radar name="Scored" dataKey="score" stroke="#10b981" fill="#10b981" fillOpacity={0.25} />
                </RadarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full w-full items-center justify-center text-zinc-500 text-xs">
                No subject-wise exam scores registered.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* AI Academic Advisor & Predictions Card */}
      {predictions && (
        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/20 backdrop-blur-md relative overflow-hidden">
          {/* Decorative glowing gradient border */}
          <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-500" />
          
          <div className="flex items-center gap-2 text-white mb-6">
            <Brain className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-bold">CampusIQ AI Academic Advisor</h3>
            <span className="text-[9px] uppercase tracking-wider bg-emerald-500/10 text-emerald-400 font-bold px-2 py-0.5 rounded border border-emerald-500/20 ml-2">
              Deep Learning Engine
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Predictions List */}
            <div className="space-y-4 md:col-span-1 border-r border-zinc-800/80 pr-6">
              <div>
                <span className="text-[10px] text-zinc-500 uppercase tracking-wider block mb-1">Expected Sem-End CGPA</span>
                <span className="text-lg font-bold text-white">{predictions.predicted_cgpa} <span className="text-[10px] text-zinc-500">/ 10.0</span></span>
              </div>
              <div>
                <span className="text-[10px] text-zinc-500 uppercase tracking-wider block mb-1">Academic Status Risk</span>
                <span className={`text-xs font-bold uppercase ${predictions.predicted_status === "clear" ? "text-emerald-400" : "text-red-400 animate-pulse"}`}>
                  {predictions.predicted_status === "clear" ? "Low Risk" : "High Risk"}
                </span>
                <span className="text-[10px] text-zinc-500 block">Probability: {Math.round(predictions.at_risk_probability * 100)}%</span>
              </div>
              <div>
                <span className="text-[10px] text-zinc-500 uppercase tracking-wider block mb-1">Corporate Placement Readiness</span>
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${
                        predictions.placement_readiness_status === "high" 
                          ? "bg-emerald-500" 
                          : (predictions.placement_readiness_status === "moderate" ? "bg-amber-500" : "bg-red-500")
                      }`}
                      style={{ width: `${predictions.placement_readiness_score}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold text-zinc-300">{predictions.placement_readiness_score}%</span>
                </div>
              </div>
            </div>

            {/* Recommendations List */}
            <div className="md:col-span-2 flex flex-col justify-center">
              <h4 className="text-xs font-bold text-zinc-300 mb-3 uppercase tracking-wider">AI Advisory Recommendations</h4>
              <div className="space-y-3">
                {predictions.recommendations?.map((rec: string, index: number) => (
                  <div key={index} className="flex gap-3 p-3.5 rounded-xl border border-zinc-800/40 bg-zinc-950/40 text-zinc-400 text-xs">
                    <Compass className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed font-light">{rec}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Current Semester Grades Table */}
      <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/10 backdrop-blur-md">
        <h3 className="text-sm font-bold text-white mb-6">Current Semester Subject Grades</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-500 font-bold uppercase tracking-wider">
                <th className="pb-4">Subject</th>
                <th className="pb-4">Internal 1</th>
                <th className="pb-4">Internal 2</th>
                <th className="pb-4">Assignment</th>
                <th className="pb-4">End Sem Exam</th>
                <th className="pb-4">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900/60">
              {Object.entries(stats.subject_marks || {}).map(([code, info]: any) => (
                <tr key={code} className="hover:bg-zinc-900/20 text-zinc-300">
                  <td className="py-4 font-semibold text-white">
                    <div>{info.subject_name}</div>
                    <span className="text-[10px] text-zinc-500 font-mono font-medium">{code}</span>
                  </td>
                  <td className="py-4">
                    {info.scores?.internal_1 ? `${info.scores.internal_1.obtained} / ${info.scores.internal_1.max}` : "—"}
                  </td>
                  <td className="py-4">
                    {info.scores?.internal_2 ? `${info.scores.internal_2.obtained} / ${info.scores.internal_2.max}` : "—"}
                  </td>
                  <td className="py-4">
                    {info.scores?.assignment ? `${info.scores.assignment.obtained} / ${info.scores.assignment.max}` : "—"}
                  </td>
                  <td className="py-4 font-medium text-zinc-200">
                    {info.scores?.end_sem ? `${info.scores.end_sem.obtained} / ${info.scores.end_sem.max}` : "—"}
                  </td>
                  <td className="py-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      info.scores?.end_sem?.grade === "F" 
                        ? "bg-red-500/10 text-red-400 border border-red-500/20" 
                        : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                    }`}>
                      {info.scores?.end_sem?.grade || "N/A"}
                    </span>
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
