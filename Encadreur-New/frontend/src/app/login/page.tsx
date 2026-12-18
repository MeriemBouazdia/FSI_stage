"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, GraduationCap, LockKeyhole, Mail } from "lucide-react";
import { api } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [show,setShow] = useState(false);
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!email || !password) return setError("Email and password are required.");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", { email, password });
      localStorage.setItem("encadreur_token", data.token);
      localStorage.setItem("encadreur_user", JSON.stringify(data.user));
      router.push("/dashboard");
    } catch (e: any) {
      setError(e.response?.data?.message || "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.1fr_.9fr]">
      <section className="hidden lg:flex relative flex-col justify-between overflow-hidden bg-slate-950 p-12 text-white">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl"/>
        <div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-500"><GraduationCap/></div><div><p className="font-semibold">Gestion des Stages</p><p className="text-xs text-slate-400">Encadreur Portal</p></div></div>
        <div className="relative max-w-xl"><p className="mb-4 text-sm font-semibold uppercase tracking-[.2em] text-indigo-300">Supervision workspace</p><h1 className="text-5xl leading-tight font-semibold">Guide students toward successful internships.</h1><p className="mt-6 text-lg text-slate-300">Manage supervised students, review projects and securely transmit selected lists.</p></div>
        <p className="text-sm text-slate-500">University Internship Management System</p>
      </section>
      <section className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-md">
          <div className="mb-8"><p className="text-sm font-semibold text-indigo-600">Encadreur access</p><h2 className="mt-2 text-3xl font-semibold text-slate-950">Welcome back</h2><p className="mt-2 text-sm text-slate-500">Sign in to your supervision account.</p></div>
          {error && <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          <label className="mb-2 block text-sm font-medium text-slate-700">Email address</label>
          <div className="relative mb-5"><Mail className="absolute left-4 top-3.5 text-slate-400" size={18}/><input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="encadreur@university.edu" className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50"/></div>
          <label className="mb-2 block text-sm font-medium text-slate-700">Password</label>
          <div className="relative"><LockKeyhole className="absolute left-4 top-3.5 text-slate-400" size={18}/><input type={show?"text":"password"} value={password} onChange={(e)=>setPassword(e.target.value)} placeholder="Enter your password" className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-12 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50"/><button type="button" aria-label={show?"Hide password":"Show password"} onClick={()=>setShow(!show)} className="absolute right-3 top-3 text-slate-400">{show?<EyeOff size={20}/>:<Eye size={20}/>}</button></div>
          <button disabled={loading} className="mt-6 h-12 w-full rounded-xl bg-indigo-600 font-semibold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-60">{loading?"Signing in...":"Sign in"}</button>
        </form>
      </section>
    </main>
  );
}
