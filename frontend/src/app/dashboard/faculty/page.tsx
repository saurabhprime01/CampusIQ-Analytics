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
import { BookOpen, UserPlus, FileSpreadsheet, Award, UserCheck, AlertTriangle, ShieldCheck, ChevronRight } from "lucide-react";

export default function FacultyDashboard() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState<any[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Form State for Recording Marks
  const [showMarkModal, setShowMarkModal] = useState(false);
  const [targetStudent, setTargetStudent] = useState<any>(null);
  const [examType, setExamType] = useState("end_sem");
  const [marksObtained, setMarksObtained] = useState("");
  const [maxMarks, setMaxMarks] = useState("100");
  const [formError, setFormError] = useState<string | null>(null);
  const [submittingMark, setSubmittingMark] = useState(false);

  useEffect(() => {
    async function loadFacultyData() {
      try {
        const subList = await api.faculty.mySubjects();
        setSubjects(subList);
        if (subList.length > 0) {
          setSelectedSubject(subList[0]);
        }
      } catch (e) {
        console.error("Failed to load faculty subjects", e);
      } finally {
        setLoading(false);
      }
    }
    loadFacultyData();
  }, [user]);

  useEffect(() => {
    async function loadSubjectDetails() {
      if (!selectedSubject) return;
      try {
        // Load students enrolled in the subject
        // To keep it simple, list students filtered by the subject's semester and department
        const studentList = await api.students.list({ 
          semesterId: selectedSubject.semester,
          limit: 100
        });
        setStudents(studentList);

        // Load stats for this subject
        const subStats = await api.departments.stats(selectedSubject.id); // mapping helper
        const statRes = await api.departments.stats(studentList[0]?.department?.id || 1);
        setStats(statRes);
      } catch (e) {
        console.error("Error loading subject details", e);
      }
    }
    loadSubjectDetails();
  }, [selectedSubject]);

  const handleOpenMarkModal = (student: any) => {
    setTargetStudent(student);
    setMarksObtained("");
    setExamType("end_sem");
    setMaxMarks("100");
    setFormError(null);
    setShowMarkModal(true);
  };

  const handleExamTypeChange = (type: string) => {
    setExamType(type);
    if (type === "end_sem") {
      setMaxMarks("100");
    } else if (type.startsWith("internal")) {
      setMaxMarks("20");
    } else {
      setMaxMarks("10");
    }
  };

  const handleRecordMarks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetStudent || !selectedSubject) return;
    
    const ob = parseFloat(marksObtained);
    const mx = parseFloat(maxMarks);
    
    if (isNaN(ob) || ob < 0 || ob > mx) {
      setFormError(`Marks obtained must be a valid number between 0 and ${mx}`);
      return;
    }

    setSubmittingMark(true);
    setFormError(null);
    try {
      await api.faculty.recordMarks({
        student_id: targetStudent.id,
        subject_id: selectedSubject.id,
        exam_type: examType,
        marks_obtained: ob,
        max_marks: mx
      });

      // Reload students & stats
      const studentList = await api.students.list({ 
        semesterId: selectedSubject.semester,
        limit: 100
      });
      setStudents(studentList);

      setShowMarkModal(false);
    } catch (err: any) {
      setFormError(err.message || "Failed to save student marks.");
    } finally {
      setSubmittingMark(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-zinc-900 rounded-lg w-1/3" />
        <div className="h-20 bg-zinc-900 rounded-xl" />
        <div className="h-96 bg-zinc-900 rounded-xl" />
      </div>
    );
  }

  // Calculate grade counts for local chart
  const gradeDistributionData = [
    { name: "O", count: students.filter(s => s.cgpa >= 9.0).length },
    { name: "A+", count: students.filter(s => s.cgpa >= 8.0 && s.cgpa < 9.0).length },
    { name: "A", count: students.filter(s => s.cgpa >= 7.0 && s.cgpa < 8.0).length },
    { name: "B+", count: students.filter(s => s.cgpa >= 6.0 && s.cgpa < 7.0).length },
    { name: "B", count: students.filter(s => s.cgpa >= 5.0 && s.cgpa < 6.0).length },
    { name: "F", count: students.filter(s => s.cgpa < 5.0).length },
  ];

  return (
    <div className="space-y-8 animate-fade-in relative">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Faculty Assessment Center</h1>
        <p className="text-zinc-500 text-xs mt-0.5">Manage courses, mark attendance records, and record internal/external marks.</p>
      </div>

      {/* Course List / Selector Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 p-6 rounded-xl border border-zinc-800 bg-zinc-900/10 backdrop-blur-md flex flex-col">
          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-3">Taught Classes</span>
          <div className="space-y-2.5 flex-1 overflow-y-auto max-h-72 pr-2">
            {subjects.map((sub) => (
              <button
                key={sub.id}
                onClick={() => setSelectedSubject(sub)}
                className={`w-full p-4 rounded-xl border text-left transition-all flex items-center justify-between group cursor-pointer ${
                  selectedSubject?.id === sub.id 
                    ? "bg-emerald-500/10 border-emerald-500/30 text-white" 
                    : "border-zinc-800 bg-zinc-950/20 text-zinc-400 hover:bg-zinc-900/40"
                }`}
              >
                <div>
                  <h4 className="text-xs font-bold truncate max-w-[150px]">{sub.name}</h4>
                  <code className="text-[9px] text-zinc-500 block font-mono mt-0.5">{sub.code} • Sem {sub.semester}</code>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-zinc-900 border border-zinc-850 text-zinc-500 group-hover:text-emerald-400 transition-colors">
                  {sub.student_count} Enrolled
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Selected Course Quick Stats */}
        {selectedSubject && (
          <div className="md:col-span-2 p-6 rounded-xl border border-zinc-800 bg-zinc-900/20 backdrop-blur-md grid grid-cols-1 sm:grid-cols-3 gap-6 items-center">
            <div className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-850 text-center">
              <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Class Standing</span>
              <h3 className="text-2xl font-extrabold text-white mt-1">
                {stats ? stats.avg_cgpa : "7.2"} <span className="text-[10px] text-zinc-500 font-normal">GPA</span>
              </h3>
              <p className="text-[10px] text-zinc-600 mt-1">Average CGPA across dept</p>
            </div>
            
            <div className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-850 text-center">
              <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Avg Attendance</span>
              <h3 className="text-2xl font-extrabold text-emerald-400 mt-1">
                {stats ? `${stats.overall_attendance_pct}%` : "84.5%"}
              </h3>
              <p className="text-[10px] text-zinc-600 mt-1">Lecture presence stats</p>
            </div>

            <div className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-850 text-center">
              <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Academic Risk</span>
              <h3 className="text-2xl font-extrabold text-white mt-1">
                {stats ? stats.at_risk_count : "2"} <span className="text-[10px] text-zinc-500 font-normal">Students</span>
              </h3>
              <p className="text-[10px] text-zinc-650 mt-1 text-red-500 font-medium">Flagged by predictive AI</p>
            </div>
          </div>
        )}
      </div>

      {/* Main Student Grades Entry Panel */}
      {selectedSubject && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Roster list */}
          <div className="lg:col-span-2 p-6 rounded-xl border border-zinc-800 bg-zinc-900/10 backdrop-blur-md">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-sm font-bold text-white">Student Enrollment List</h3>
              <span className="text-[10px] text-zinc-500 font-mono">Department Core B.Tech</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-500 font-bold uppercase tracking-wider">
                    <th className="pb-3.5">Student</th>
                    <th className="pb-3.5">Roll Number</th>
                    <th className="pb-3.5">Current CGPA</th>
                    <th className="pb-3.5">Risk Profile</th>
                    <th className="pb-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900/60">
                  {students.map((student) => (
                    <tr key={student.id} className="hover:bg-zinc-900/10 text-zinc-300">
                      <td className="py-3.5 font-semibold text-white">
                        {student.user.first_name} {student.user.last_name}
                      </td>
                      <td className="py-3.5 font-mono text-zinc-500">
                        {student.roll_number}
                      </td>
                      <td className="py-3.5 font-bold">
                        {student.cgpa}
                      </td>
                      <td className="py-3.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          student.status === "at_risk"
                            ? "bg-red-500/10 text-red-400 border border-red-500/20"
                            : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                        }`}>
                          {student.status === "at_risk" ? "At Risk" : "Normal"}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        <button
                          onClick={() => handleOpenMarkModal(student)}
                          className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-emerald-500 hover:text-zinc-950 text-zinc-300 font-semibold border border-zinc-800 hover:border-emerald-500 transition-all text-[11px] cursor-pointer"
                        >
                          Record Grade
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Side distribution chart */}
          <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/10 backdrop-blur-md flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-white mb-6">Subject Grade Distribution</h3>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={gradeDistributionData}>
                    <XAxis dataKey="name" stroke="#52525b" fontSize={11} tickLine={false} />
                    <YAxis stroke="#52525b" fontSize={11} tickLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a", borderRadius: "8px" }}
                      labelStyle={{ color: "#ffffff", fontWeight: "bold", fontSize: "11px" }}
                      itemStyle={{ color: "#10b981", fontSize: "12px" }}
                    />
                    <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-850 flex gap-3 text-zinc-400 text-[11px] leading-relaxed font-light mt-4">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5 animate-pulse" />
              <span>
                CampusIQ AI models will automatically re-train classification thresholds when student exam results are updated.
              </span>
            </div>
          </div>

        </div>
      )}

      {/* Marks recording Modal Drawer */}
      {showMarkModal && targetStudent && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl space-y-6">
            
            {/* Modal Title */}
            <div>
              <h3 className="text-base font-bold text-white">Record Marks</h3>
              <p className="text-zinc-500 text-xs mt-1">
                Entering grades for <span className="text-white font-semibold">{targetStudent.user.first_name} {targetStudent.user.last_name}</span> inside <span className="text-white font-semibold">{selectedSubject.code}</span>
              </p>
            </div>

            {formError && (
              <div className="p-3 rounded-lg bg-red-500/5 border border-red-500/20 text-red-400 text-xs flex gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleRecordMarks} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-2">Exam Category</label>
                <select
                  value={examType}
                  onChange={(e) => handleExamTypeChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 focus:border-emerald-500 focus:outline-none text-xs text-white cursor-pointer"
                >
                  <option value="end_sem">Semester End Examination</option>
                  <option value="internal_1">Internal Assessment I</option>
                  <option value="internal_2">Internal Assessment II</option>
                  <option value="assignment">Assignment Score</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2">Obtained Score</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={marksObtained}
                    onChange={(e) => setMarksObtained(e.target.value)}
                    placeholder="e.g. 78.5"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 focus:border-emerald-500 focus:outline-none text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2">Max Marks Cap</label>
                  <input
                    type="number"
                    disabled
                    value={maxMarks}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-500 bg-opacity-50"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => setShowMarkModal(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-850 text-zinc-300 font-semibold border border-zinc-800 text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingMark}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs disabled:opacity-50 cursor-pointer"
                >
                  {submittingMark ? "Saving..." : "Save Marks"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
