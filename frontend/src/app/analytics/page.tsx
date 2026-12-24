'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend,
} from 'recharts';
import { CheckCircle2, XCircle, Activity, Target } from 'lucide-react';
import { analytics as analyticsApi, type TopicsData, type AccuracyData, type DashboardData } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

// Reusable Glass Card Component
const GlassCard = ({ children, className = "", delay = 0 }: any) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, delay, ease: 'easeOut' }}
    className={`bg-slate-900/40 backdrop-blur-xl border border-slate-800/80 rounded-[28px] p-7 shadow-2xl shadow-black/40 flex flex-col ${className}`}
  >
    {children}
  </motion.div>
);

export default function AnalyticsDashboard() {
  const { token } = useAuth();
  
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [topics, setTopics] = useState<TopicsData | null>(null);
  const [accuracy, setAccuracy] = useState<AccuracyData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      analyticsApi.dashboard(token),
      analyticsApi.topics(token),
      analyticsApi.accuracy(token)
    ])
      .then(([d, t, a]) => { 
        setDashboard(d);
        setTopics(t);
        setAccuracy(a);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  // Derived Data
  const statCards = [
    { title: "Total Submissions", value: accuracy?.total || 0, icon: Activity, color: "text-indigo-400" },
    { title: "Accepted", value: accuracy?.accepted || 0, icon: CheckCircle2, color: "text-emerald-400" },
    { title: "Wrong Answer", value: accuracy?.wrongAnswer || 0, icon: XCircle, color: "text-rose-400" },
    { title: "Accuracy", value: `${accuracy?.accuracy || 0}%`, icon: Target, color: "text-indigo-400" }
  ];

  const verdictData = accuracy ? [
    { name: 'Accepted', value: accuracy.accepted, color: '#10b981' },
    { name: 'Wrong Answer', value: accuracy.wrongAnswer, color: '#f43f5e' },
    { name: 'TLE', value: accuracy.timeLimitExceeded, color: '#eab308' },
    { name: 'Other', value: Math.max(0, accuracy.total - accuracy.accepted - accuracy.wrongAnswer - accuracy.timeLimitExceeded), color: '#71717a' },
  ].filter(d => d.value > 0) : [];

  const topicData = (topics?.all || []).slice(0, 8).map(t => ({
    topic: t.topic.length > 12 ? t.topic.slice(0, 12) + '…' : t.topic,
    accuracy: t.accuracy
  }));

  const platformData = (dashboard?.platformDistribution || []).map((p, i) => {
    const colors = ['#6366f1', '#f59e0b', '#ec4899', '#22c55e', '#3b82f6'];
    return { name: p.platform, value: p.count, color: colors[i % colors.length] };
  });

  const hardnessData = (dashboard?.difficultyDistribution || []).map((d, i) => {
    const colors = ['#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'];
    return { level: d.difficulty, count: d.count, color: colors[i % colors.length] };
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 p-8 flex items-center justify-center">
         <div className="animate-pulse flex flex-col items-center">
            <div className="w-12 h-12 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin mb-4" />
            <p className="text-slate-400">Loading Analytics Data...</p>
         </div>
      </div>
    );
  }

  return (
    <div className="relative bg-slate-950 text-slate-200 font-sans min-h-screen p-4 sm:p-6 lg:p-8 overflow-hidden rounded-3xl">
      {/* Background abstract glowing blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-900/20 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-emerald-900/10 blur-[120px] pointer-events-none" />

      <div className="relative max-w-7xl mx-auto space-y-8 z-10 w-full">
        
        {/* Header */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }}>
          <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-br from-white via-slate-200 to-slate-500 bg-clip-text text-transparent">
            Performance Analytics
          </h1>
          <p className="text-slate-400 mt-2 font-medium">Deep dive into your competitive programming metrics</p>
        </motion.div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {statCards.map((stat, i) => (
            <GlassCard key={i} delay={i * 0.1}>
              <div className="flex items-center justify-between mb-6">
                <p className="text-sm font-semibold text-slate-400 capitalize tracking-wide">{stat.title}</p>
                <div className={`p-2.5 rounded-2xl bg-slate-800/50 backdrop-blur-md border border-slate-700/50`}>
                  <stat.icon className={`w-5 h-5 ${stat.color}`} />
                </div>
              </div>
              <div className="relative group">
                <div className={`absolute -inset-2 blur-2xl opacity-20 group-hover:opacity-40 transition-opacity duration-500 ${stat.color.replace('text-', 'bg-')}`} />
                <p className={`relative text-5xl font-black tracking-tight ${stat.color}`}>
                  {stat.value}
                </p>
              </div>
            </GlassCard>
          ))}
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Verdict Distribution - 1 col */}
          <GlassCard delay={0.4} className="lg:col-span-1 h-[420px] group hover:border-slate-700/80 transition-colors">
            <h3 className="text-xl font-bold tracking-tight mb-6">Verdict Distribution</h3>
            <div className="flex-1 min-h-[0] relative w-full h-full pb-8">
              {verdictData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                  <PieChart>
                    <Pie
                      data={verdictData}
                      cx="50%"
                      cy="45%"
                      innerRadius={80}
                      outerRadius={110}
                      paddingAngle={6}
                      dataKey="value"
                      stroke="none"
                      cornerRadius={6}
                    >
                      {verdictData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.8)', backdropFilter: 'blur(12px)', borderColor: '#1e293b', borderRadius: '16px' }}
                      itemStyle={{ color: '#e2e8f0', fontWeight: 600 }}
                    />
                    <Legend verticalAlign="bottom" height={40} iconType="circle" iconSize={10} wrapperStyle={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex w-full h-full items-center justify-center text-slate-500 italic pb-8">No data available</div>
              )}
            </div>
          </GlassCard>

          {/* Topic Accuracy - 2 cols */}
          <GlassCard delay={0.5} className="lg:col-span-2 h-[420px] group hover:border-slate-700/80 transition-colors">
            <h3 className="text-xl font-bold tracking-tight mb-6">Topic Accuracy</h3>
            <div className="flex-1 min-h-[0] relative w-full h-full pb-8">
              {topicData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                  <BarChart data={topicData} layout="vertical" margin={{ left: 50, right: 20 }}>
                    <XAxis type="number" domain={[0, 100]} stroke="#475569" tickLine={false} axisLine={false} tick={{ fontSize: 13, fill: '#64748b' }} />
                    <YAxis dataKey="topic" type="category" stroke="#e2e8f0" tickLine={false} axisLine={false} tick={{ fontSize: 13, fontWeight: 500 }} />
                    <Tooltip 
                      formatter={(v: any) => [`${v}%`, 'Accuracy']}
                      cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }}
                      contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.8)', backdropFilter: 'blur(12px)', borderColor: '#1e293b', borderRadius: '16px' }}
                      itemStyle={{ fontWeight: 600 }}
                    />
                    <Bar dataKey="accuracy" radius={[0, 8, 8, 0]} barSize={28}>
                      {topicData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={`url(#topicGradient-${index})`} />
                      ))}
                    </Bar>
                    <defs>
                      {topicData.map((_, index) => (
                        <linearGradient key={`topicGradient-${index}`} id={`topicGradient-${index}`} x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#4f46e5" />
                          <stop offset="100%" stopColor="#818cf8" />
                        </linearGradient>
                      ))}
                    </defs>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex w-full h-full items-center justify-center text-slate-500 italic pb-8">No topic data available</div>
              )}
            </div>
          </GlassCard>

          {/* Hardness Scale - 2 cols */}
          <GlassCard delay={0.6} className="lg:col-span-2 h-[420px] group hover:border-slate-700/80 transition-colors">
            <h3 className="text-xl font-bold tracking-tight mb-6">Problems Solved per Difficulty</h3>
            <div className="flex-1 min-h-[0] relative w-full h-full pb-8">
              {hardnessData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                  <BarChart data={hardnessData} margin={{ top: 20 }}>
                    <XAxis dataKey="level" stroke="#e2e8f0" tickLine={false} axisLine={false} tick={{ fontSize: 14, fontWeight: 500 }} />
                    <YAxis stroke="#64748b" tickLine={false} axisLine={false} tick={{ fontSize: 13 }} />
                    <Tooltip 
                      cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }}
                      contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.8)', backdropFilter: 'blur(12px)', borderColor: '#1e293b', borderRadius: '16px' }}
                      itemStyle={{ fontWeight: 600 }}
                    />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]} barSize={56}>
                      {hardnessData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex w-full h-full items-center justify-center text-slate-500 italic pb-8">No difficulty data available</div>
              )}
            </div>
          </GlassCard>

          {/* Platform Distribution - 1 col */}
          <GlassCard delay={0.7} className="lg:col-span-1 h-[420px] group hover:border-slate-700/80 transition-colors">
            <h3 className="text-xl font-bold tracking-tight mb-6">Platform Breakdown</h3>
            <div className="flex-1 min-h-[0] relative w-full h-full pb-8">
              {platformData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                  <PieChart>
                    <Pie
                      data={platformData}
                      cx="50%"
                      cy="45%"
                      innerRadius={0}
                      outerRadius={120}
                      dataKey="value"
                      stroke="#0f172a"
                      strokeWidth={4}
                    >
                      {platformData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(v: any) => [`${v}`, 'Solved']}
                      contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.8)', backdropFilter: 'blur(12px)', borderColor: '#1e293b', borderRadius: '16px' }}
                      itemStyle={{ fontWeight: 600 }}
                    />
                    <Legend verticalAlign="bottom" height={40} iconType="circle" iconSize={10} wrapperStyle={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex w-full h-full items-center justify-center text-slate-500 italic pb-8">No platform data available</div>
              )}
            </div>
          </GlassCard>

        </div>
      </div>
    </div>
  );
}
