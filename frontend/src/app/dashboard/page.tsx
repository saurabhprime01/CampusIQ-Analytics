"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function DashboardRedirect() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (user) {
        const role = user.role.toLowerCase().trim();
        if (role === "admin") {
          router.push("/dashboard/admin");
        } else if (role === "faculty") {
          router.push("/dashboard/faculty");
        } else if (role === "hod") {
          router.push("/dashboard/hod");
        } else if (role === "principal" || role === "dean") {
          router.push("/dashboard/principal");
        } else if (role === "student") {
          router.push("/dashboard/student");
        } else if (role === "parent") {
          router.push("/dashboard/parent");
        } else {
          router.push("/");
        }
      } else {
        router.push("/login");
      }
    }
  }, [user, loading, router]);

  return (
    <div className="flex h-screen w-full items-center justify-center bg-zinc-950 text-zinc-400">
      <div className="flex flex-col items-center gap-4">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
        <p className="text-sm font-medium tracking-wide">Routing dashboard session...</p>
      </div>
    </div>
  );
}
