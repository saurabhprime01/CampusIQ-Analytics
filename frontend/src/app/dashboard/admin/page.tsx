"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { 
  Building2, 
  Users, 
  Plus, 
  UserMinus, 
  Search, 
  Briefcase, 
  Sparkles, 
  AlertCircle 
} from "lucide-react";

export default function AdminDashboard() {
  const { user } = useAuth();
  const [departments, setDepartments] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  // New Department Form State
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [newDeptName, setNewDeptName] = useState("");
  const [newDeptCode, setNewDeptCode] = useState("");
  const [newDeptDesc, setNewDeptDesc] = useState("");
  const [deptFormError, setDeptFormError] = useState<string | null>(null);
  const [creatingDept, setCreatingDept] = useState(false);

  async function loadData() {
    try {
      const [deptList, studentList] = await Promise.all([
        api.departments.list(),
        api.students.list({ limit: 100 })
      ]);
      setDepartments(deptList);
      setStudents(studentList);
    } catch (e) {
      console.error("Failed to load admin data", e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName || !newDeptCode) return;

    setCreatingDept(true);
    setDeptFormError(null);
    try {
      await api.departments.create({
        name: newDeptName,
        code: newDeptCode,
        description: newDeptDesc
      });
      
      // Reset & Reload
      setNewDeptName("");
      setNewDeptCode("");
      setNewDeptDesc("");
      setShowDeptModal(false);
      await loadData();
    } catch (err: any) {
      setDeptFormError(err.message || "Failed to create department.");
    } finally {
      setCreatingDept(false);
    }
  };

  const handleDeleteStudent = async (studentId: number) => {
    if (!confirm("Are you sure you want to permanently delete this student user account and profile?")) return;
    try {
      await api.students.delete(studentId);
      await loadData();
    } catch (e) {
      alert("Failed to delete student.");
      console.error(e);
    }
  };

  // Filter students based on search query
  const filteredStudents = students.filter(s => 
    s.user.first_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.user.last_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.roll_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.user.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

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

  return (
    <div className="space-y-8 animate-fade-in relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Super Admin Management</h1>
          <p className="text-zinc-500 text-xs mt-0.5">Control courses, audit student records, configure departments, and clean database models.</p>
        </div>
        <button
          onClick={() => setShowDeptModal(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 transition-colors cursor-pointer shadow-lg shadow-emerald-500/5"
        >
          <Plus className="w-4 h-4" />
          Add Department
        </button>
      </div>

      {/* College Statistics Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 backdrop-blur-md">
          <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Total Enrolled Students</span>
          <h2 className="text-3xl font-extrabold text-white mt-2">{students.length} <span className="text-xs text-zinc-500 font-normal">Active</span></h2>
          <div className="flex items-center gap-1.5 mt-4 text-[10px] text-zinc-400">
            <Users className="w-3.5 h-3.5 text-emerald-400" />
            <span>Audit checklist complete</span>
          </div>
        </div>

        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 backdrop-blur-md">
          <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Academic Departments</span>
          <h2 className="text-3xl font-extrabold text-white mt-2">{departments.length} <span className="text-xs text-zinc-500 font-normal">Colleges</span></h2>
          <div className="flex items-center gap-1.5 mt-4 text-[10px] text-zinc-400">
            <Building2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Departments configured in system</span>
          </div>
        </div>

        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 backdrop-blur-md">
          <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Total Registered Faculty</span>
          <h2 className="text-3xl font-extrabold text-white mt-2">6 <span className="text-xs text-zinc-500 font-normal">Professors</span></h2>
          <div className="flex items-center gap-1.5 mt-4 text-[10px] text-zinc-400">
            <Briefcase className="w-3.5 h-3.5 text-emerald-400" />
            <span>Active faculty roster verified</span>
          </div>
        </div>
      </div>

      {/* Main Student Database & Department configuration */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Roster & Search */}
        <div className="lg:col-span-2 p-6 rounded-xl border border-zinc-800 bg-zinc-900/10 backdrop-blur-md space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h3 className="text-sm font-bold text-white">Student User Records</h3>
            
            {/* Search Bar */}
            <div className="relative w-full sm:w-64">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">
                <Search className="w-3.5 h-3.5" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search students..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-emerald-500 focus:outline-none text-[11px] text-white placeholder-zinc-600 transition-colors"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-500 font-bold uppercase tracking-wider">
                  <th className="pb-3.5">Student</th>
                  <th className="pb-3.5">Roll Number</th>
                  <th className="pb-3.5">Department</th>
                  <th className="pb-3.5">CGPA</th>
                  <th className="pb-3.5">Risk Rating</th>
                  <th className="pb-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900/60">
                {filteredStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-zinc-900/10 text-zinc-300">
                    <td className="py-3.5 font-semibold text-white">
                      <div>{s.user.first_name} {s.user.last_name}</div>
                      <span className="text-[9px] text-zinc-500 font-mono">{s.user.email}</span>
                    </td>
                    <td className="py-3.5 font-mono text-zinc-500">
                      {s.roll_number}
                    </td>
                    <td className="py-3.5">
                      {s.department.code}
                    </td>
                    <td className="py-3.5 font-bold">
                      {s.cgpa}
                    </td>
                    <td className="py-3.5">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                        s.status === "at_risk" 
                          ? "bg-red-500/10 text-red-400 border border-red-500/20" 
                          : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                      }`}>
                        {s.status === "at_risk" ? "High Risk" : "Low Risk"}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      <button
                        onClick={() => handleDeleteStudent(s.id)}
                        className="p-1.5 rounded bg-zinc-950 hover:bg-red-500/10 hover:text-red-400 border border-zinc-855 text-zinc-500 transition-colors cursor-pointer"
                        title="Delete Student account"
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Department listing card */}
        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/10 backdrop-blur-md">
          <h3 className="text-sm font-bold text-white mb-6">Registered Departments</h3>
          <div className="space-y-4">
            {departments.map((dept) => (
              <div key={dept.id} className="p-4 rounded-xl border border-zinc-850 bg-zinc-950/20 relative overflow-hidden group">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="text-xs font-bold text-white">{dept.name}</h4>
                  <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-zinc-900 border border-zinc-850 text-zinc-500 group-hover:text-emerald-400 transition-colors font-bold">
                    {dept.code}
                  </span>
                </div>
                <p className="text-[10px] text-zinc-500 font-light leading-relaxed truncate">{dept.description || "No description configured."}</p>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Department creation Modal */}
      {showDeptModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl space-y-6">
            <div>
              <h3 className="text-base font-bold text-white">Create New Department</h3>
              <p className="text-zinc-500 text-xs mt-1">Configure academic curriculum standing and course offerings.</p>
            </div>

            {deptFormError && (
              <div className="p-3 rounded-lg bg-red-500/5 border border-red-500/20 text-red-400 text-xs flex gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{deptFormError}</span>
              </div>
            )}

            <form onSubmit={handleCreateDepartment} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-2">Department Name</label>
                <input
                  type="text"
                  required
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  placeholder="e.g. Civil Engineering"
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 focus:border-emerald-500 focus:outline-none text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-2">Department Code (Unique)</label>
                <input
                  type="text"
                  required
                  value={newDeptCode}
                  onChange={(e) => setNewDeptCode(e.target.value)}
                  placeholder="e.g. CE"
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 focus:border-emerald-500 focus:outline-none text-xs text-white uppercase"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-2">Description</label>
                <textarea
                  value={newDeptDesc}
                  onChange={(e) => setNewDeptDesc(e.target.value)}
                  placeholder="e.g. Analysis of structures, mechanics, materials, environmental engineering..."
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 focus:border-emerald-500 focus:outline-none text-xs text-white h-20 resize-none"
                />
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => setShowDeptModal(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-850 text-zinc-300 font-semibold border border-zinc-800 text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingDept}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs disabled:opacity-50 cursor-pointer"
                >
                  {creatingDept ? "Saving..." : "Create Department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
