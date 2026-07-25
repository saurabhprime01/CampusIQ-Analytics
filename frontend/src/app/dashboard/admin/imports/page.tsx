"use client";

import React, { useState } from "react";
import { api } from "@/lib/api";
import { UploadCloud, CheckCircle2, AlertTriangle, FileSpreadsheet, ArrowRight, ShieldCheck } from "lucide-react";

export default function Imports() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<any>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setError(null);
      setSuccessData(null);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setError(null);
    setSuccessData(null);
    try {
      const response = await api.analytics.importFile(file);
      setSuccessData(response.data);
      setFile(null);
    } catch (err: any) {
      setError(err.message || "Failed to process and clean file. Verify column structure.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Cleansing Spreadsheets Importer</h1>
        <p className="text-zinc-500 text-xs mt-0.5">Upload CSV or Excel sheets. The Pandas data-cleansing pipeline handles absents, duplicate roll entries, and normalizes scores.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* File Drag / Selector block */}
        <div className="lg:col-span-2 space-y-6">
          <div className="p-8 rounded-xl border border-zinc-800 bg-zinc-900/10 backdrop-blur-md">
            
            {error && (
              <div className="mb-6 p-4 rounded-xl bg-red-500/5 border border-red-500/20 text-red-400 text-xs flex gap-3">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <div>
                  <h4 className="font-bold mb-0.5">Ingest Cleansing Failure</h4>
                  <p className="leading-relaxed font-light">{error}</p>
                </div>
              </div>
            )}

            {successData && (
              <div className="mb-6 p-6 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-zinc-300 space-y-4">
                <div className="flex gap-3 text-emerald-400">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <div>
                    <h4 className="font-bold text-sm">Data Cleansed & Imported Successfully!</h4>
                    <p className="text-xs text-zinc-400 font-light mt-0.5">Rosters and marks models have been updated successfully.</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="p-3.5 bg-zinc-950/40 rounded-lg border border-zinc-850">
                    <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Rows Analysed</span>
                    <h3 className="text-xl font-extrabold text-white mt-1">{successData.records_processed} Rows</h3>
                  </div>
                  <div className="p-3.5 bg-zinc-950/40 rounded-lg border border-zinc-850">
                    <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">SQL Updates</span>
                    <h3 className="text-xl font-extrabold text-emerald-400 mt-1">+{successData.database_inserts} Records</h3>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleUpload} className="space-y-6">
              {/* Drop Box */}
              <div className="border-2 border-dashed border-zinc-800 hover:border-emerald-500/50 rounded-xl bg-zinc-950/20 p-10 text-center transition-colors relative cursor-pointer group">
                <input
                  type="file"
                  accept=".csv, .xlsx, .xls"
                  onChange={handleFileChange}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
                
                <div className="space-y-4">
                  <UploadCloud className="w-10 h-10 text-zinc-650 group-hover:text-emerald-400 transition-colors mx-auto" />
                  <div>
                    <span className="text-xs font-bold text-zinc-300 block">
                      {file ? file.name : "Drag your spreadsheet here or click to browse"}
                    </span>
                    <span className="text-[10px] text-zinc-600 block mt-1">
                      {file ? `${(file.size / 1024).toFixed(1)} KB` : "Supports CSV, XLSX, XLS sheets"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Upload Button */}
              {file && (
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-emerald-500 text-zinc-950 font-bold hover:bg-emerald-400 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 text-sm shadow-lg shadow-emerald-500/5 cursor-pointer"
                >
                  {loading ? "Processing dataset..." : "Process Dataset & Ingest"}
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </form>
          </div>
        </div>

        {/* Specifications guidelines */}
        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/10 backdrop-blur-md flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              Spreadsheet Column Scheme
            </h3>
            <p className="text-[11px] text-zinc-500 leading-relaxed font-light mb-6">
              To trigger the automated grade normalizations and mapping pipelines, your spreadsheet must contain precisely the following column headers:
            </p>
            
            <div className="space-y-2 font-mono text-[9px] text-zinc-400">
              {[
                { col: "roll_number", desc: "e.g. ROLL-CS-2025-001" },
                { col: "first_name", desc: "e.g. Rahul" },
                { col: "last_name", desc: "e.g. Sharma" },
                { col: "email", desc: "e.g. rahul@mail.edu" },
                { col: "department_code", desc: "e.g. CS, EC, EE, ME" },
                { col: "department_name", desc: "e.g. Computer Science" },
                { col: "semester_number", desc: "e.g. 3 (range 1-8)" },
                { col: "academic_year", desc: "e.g. 2025-2026" },
                { col: "subject_code", desc: "e.g. CS-301" },
                { col: "subject_name", desc: "e.g. Data Structures" },
                { col: "exam_type", desc: "e.g. internal_1, internal_2, end_sem, assignment" },
                { col: "marks_obtained", desc: "e.g. 84.5 (or 'A' for absent)" },
                { col: "max_marks", desc: "e.g. 100" }
              ].map((c) => (
                <div key={c.col} className="flex justify-between items-center py-1.5 border-b border-zinc-900/80">
                  <span className="text-white font-semibold">{c.col}</span>
                  <span className="text-[8px] text-zinc-600">{c.desc}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3.5 bg-zinc-950 border border-zinc-850 rounded-xl text-zinc-500 text-[10px] leading-relaxed font-light mt-6 flex gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              The pipeline handles missing marks, normalizes scores onto a 0-1 range, and updates class CGPAs in real time.
            </span>
          </div>
        </div>

      </div>
    </div>
  );
}
