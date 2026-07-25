"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { 
  LayoutDashboard, 
  Users, 
  GraduationCap, 
  Building2, 
  UploadCloud, 
  BookOpen, 
  Award, 
  Activity, 
  TrendingUp, 
  LogOut, 
  Compass, 
  FileSpreadsheet, 
  UserCheck, 
  Bell
} from "lucide-react";

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  
  if (!user) return null;
  const role = user.role.toLowerCase();

  // Define navigation items based on role
  const getNavItems = () => {
    switch (role) {
      case "admin":
        return [
          { label: "Dashboard", href: "/dashboard/admin", icon: LayoutDashboard },
          { label: "Data Imports", href: "/dashboard/admin/imports", icon: UploadCloud },
          { label: "Students Roster", href: "/dashboard/admin/students", icon: Users },
          { label: "Faculty Directory", href: "/dashboard/admin/faculty", icon: GraduationCap },
          { label: "Departments", href: "/dashboard/admin/departments", icon: Building2 },
        ];
      case "faculty":
        return [
          { label: "Faculty Dashboard", href: "/dashboard/faculty", icon: LayoutDashboard },
          { label: "My Subjects", href: "/dashboard/faculty/subjects", icon: BookOpen },
          { label: "Record Grades", href: "/dashboard/faculty/grades", icon: Award },
        ];
      case "hod":
        return [
          { label: "Department Dashboard", href: "/dashboard/hod", icon: LayoutDashboard },
          { label: "Faculty Breakdown", href: "/dashboard/hod/faculty", icon: GraduationCap },
          { label: "Academic Results", href: "/dashboard/hod/results", icon: TrendingUp },
        ];
      case "principal":
      case "dean":
        return [
          { label: "Executive Dashboard", href: "/dashboard/principal", icon: LayoutDashboard },
          { label: "Departments Ranking", href: "/dashboard/principal/departments", icon: Building2 },
          { label: "Placement Statistics", href: "/dashboard/principal/placements", icon: Compass },
        ];
      case "student":
        return [
          { label: "Academic Dashboard", href: "/dashboard/student", icon: LayoutDashboard },
          { label: "My Advisor", href: "/dashboard/student/advisor", icon: Compass },
          { label: "Achievements", href: "/dashboard/student/achievements", icon: Award },
        ];
      case "parent":
        return [
          { label: "Parent Scorecard", href: "/dashboard/parent", icon: LayoutDashboard },
          { label: "Recent Alerts", href: "/dashboard/parent/alerts", icon: Bell },
        ];
      default:
        return [
          { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }
        ];
    }
  };

  const navItems = getNavItems();

  return (
    <aside className="w-64 border-r border-zinc-800 bg-zinc-950/80 backdrop-blur-md flex flex-col h-screen fixed left-0 top-0 text-zinc-300 font-medium">
      {/* Brand Header */}
      <div className="p-6 border-b border-zinc-900 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white font-extrabold text-lg">
          C
        </div>
        <div>
          <h1 className="text-white font-bold tracking-tight text-base leading-none">CampusIQ</h1>
          <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-semibold">AI Analytics</span>
        </div>
      </div>

      {/* Nav List */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-all duration-150 ${
                isActive 
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" 
                  : "hover:bg-zinc-900/60 hover:text-white border border-transparent"
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? "text-emerald-400" : "text-zinc-500"}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* User Footer Profile */}
      <div className="p-4 border-t border-zinc-900 bg-zinc-950 flex flex-col gap-2">
        <div className="flex items-center gap-3 px-2 py-1">
          <div className="w-9 h-9 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-200 font-bold text-sm">
            {user.first_name[0]}{user.last_name[0]}
          </div>
          <div className="flex-1 overflow-hidden">
            <h4 className="text-sm font-semibold text-white truncate">{user.first_name} {user.last_name}</h4>
            <span className="text-[10px] text-zinc-500 uppercase tracking-wider block font-bold truncate">
              {role}
            </span>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-3 w-full px-4 py-2 rounded-lg text-sm text-zinc-400 hover:text-red-400 hover:bg-red-500/5 transition-colors border border-transparent"
        >
          <LogOut className="w-4 h-4 text-zinc-500 group-hover:text-red-400" />
          Logout
        </button>
      </div>
    </aside>
  );
}
