'use client';

import { useEffect, useState } from 'react';
import { motion, Variants } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Trophy, TrendingUp, Target, Activity, Zap } from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
} from 'recharts';
import { analytics, type DashboardData, type HeatmapData } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import Link from 'next/link';
import ActivityHeatmap from '@/components/ActivityHeatmap';

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
};
const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } },
};

const SKILL_GRADIENT: Record<string, string> = {
  BEGINNER: 'from-zinc-600 to-zinc-500',
  INTERMEDIATE: 'from-blue-600 to-blue-400',
  ADVANCED: 'from-purple-600 to-purple-400',
  EXPERT: 'from-amber-500 to-yellow-400',
};

export default function Dashboard() {
  const { user, token, isLoading: authLoading } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [heatmapData, setHeatmapData] = useState<HeatmapData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    Promise.all([
      analytics.dashboard(token),
      analytics.heatmap(token),
    ])
      .then(([dash, heat]) => { setData(dash); setHeatmapData(heat); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  if (authLoading || loading) return <LoadingState />;

  if (!user || !token) return <GuestBanner />;

  const radarData = data?.topicStats.slice(0, 6).map((t) => ({
    subject: t.topic.length > 12 ? t.topic.slice(0, 12) + '…' : t.topic,
    A: t.accuracy,
    fullMark: 100,
  })) ?? [];

  const stats = [
    {
      title: 'Global Rating',
      value: data?.globalRating.toLocaleString() ?? '0',
      icon: Trophy,
      sub: data?.skillLevel ?? 'BEGINNER',
      gradient: SKILL_GRADIENT[data?.skillLevel ?? 'BEGINNER'],
    },
    {
      title: 'Problems Solved',
      value: data?.problemsSolved.toLocaleString() ?? '0',
      icon: Target,
      sub: `${data?.totalSubmissions ?? 0} total attempts`,
    },
    {
      title: 'Current Streak',
      value: `${data?.streak ?? 0} days`,
      icon: Activity,
      sub: data?.streak ? '🔥 Keep it up!' : 'Solve today to start one',
    },
    {
      title: 'Accuracy',
      value: `${data?.accuracy ?? 0}%`,
      icon: TrendingUp,
      sub: `${data?.problemsSolved ?? 0} accepted`,
    },
  ];

  return (
    <motion.div className="space-y-6" variants={containerVariants} initial="hidden" animate="show">
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome back, {user.fullName.split(' ')[0]} 👋
          </h1>
          <p className="text-zinc-500 text-sm mt-1">Here&apos;s your latest performance snapshot</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
          </span>
          <span className="text-sm text-zinc-400">Live data</span>
        </div>
      </motion.div>

      {/* No data yet */}
      {!data || data.totalSubmissions === 0 ? (
        <motion.div variants={itemVariants}>
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-6 text-center space-y-3">
            <Zap className="w-8 h-8 text-blue-400 mx-auto" />
            <h3 className="font-semibold">No submissions yet</h3>
            <p className="text-zinc-400 text-sm">Connect a platform on your profile and sync your data to see analytics here.</p>
            <Link href="/profile" className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
              Go to Profile
            </Link>
          </div>
        </motion.div>
      ) : (
        <>
          {/* Stats cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map((stat, i) => (
              <motion.div key={i} variants={itemVariants}>
                <Card className="h-full">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-zinc-400">{stat.title}</CardTitle>
                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${stat.gradient ?? 'from-zinc-700 to-zinc-600'} flex items-center justify-center`}>
                      <stat.icon className="h-4 w-4 text-white" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stat.value}</div>
                    <p className="text-xs text-zinc-500 mt-1">{stat.sub}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <motion.div variants={itemVariants} className="lg:col-span-2">
              <Card className="h-full">
                <CardHeader>
                  <CardTitle>Rating Progression</CardTitle>
                </CardHeader>
                <CardContent>
                  {data.ratingHistory.length > 0 ? (
                    <div className="h-[280px] w-full">
                      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <AreaChart data={data.ratingHistory}>
                          <defs>
                            <linearGradient id="colorRating" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <XAxis dataKey="date" stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
                          <YAxis stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '8px' }}
                            itemStyle={{ color: '#fff' }}
                          />
                          <Area type="monotone" dataKey="rating" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorRating)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="h-[280px] flex items-center justify-center text-zinc-600 text-sm">
                      Rating history will appear after syncing data
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            <motion.div variants={itemVariants}>
              <Card className="h-full">
                <CardHeader>
                  <CardTitle>Topic Strengths</CardTitle>
                </CardHeader>
                <CardContent>
                  {radarData.length > 0 ? (
                    <div className="h-[280px]">
                      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                          <PolarGrid stroke="#27272a" />
                          <PolarAngleAxis dataKey="subject" tick={{ fill: '#a1a1aa', fontSize: 9 }} />
                          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                          <Radar name="Accuracy" dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
                          <Tooltip contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '8px' }} />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="h-[280px] flex items-center justify-center text-zinc-600 text-sm">
                      Sync data to see topic breakdown
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Platform distribution */}
          {data.platformDistribution.length > 0 && (
            <motion.div variants={itemVariants}>
              <Card>
                <CardHeader>
                  <CardTitle>Platform Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-3">
                    {data.platformDistribution.map((p) => (
                      <div key={p.platform} className="flex items-center gap-2 bg-zinc-800/50 border border-zinc-700 rounded-lg px-3 py-2">
                        <span className="text-sm font-semibold">{p.platform}</span>
                        <span className="text-xs text-zinc-400">{p.count} AC</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Activity Heatmap */}
          {heatmapData && (
            <motion.div variants={itemVariants}>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>Activity</span>
                    <span className="text-sm font-normal text-zinc-500">
                      {heatmapData.stats.totalSolved} problems solved
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ActivityHeatmap data={heatmapData} />
                </CardContent>
              </Card>
            </motion.div>
          )}
        </>
      )}
    </motion.div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-10 bg-zinc-800 rounded-lg w-64" />
      <div className="grid grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-28 bg-zinc-800 rounded-xl" />
        ))}
      </div>
      <div className="h-80 bg-zinc-800 rounded-xl" />
    </div>
  );
}

function GuestBanner() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center space-y-4 max-w-md">
        <div className="w-16 h-16 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center mx-auto">
          <Zap className="w-8 h-8 text-blue-400" />
        </div>
        <h2 className="text-2xl font-bold">Track your CP journey</h2>
        <p className="text-zinc-400">Sign in to see your real ratings, submissions, and personalized recommendations.</p>
        <div className="flex gap-3 justify-center">
          <Link href="/login" className="bg-blue-600 hover:bg-blue-500 px-6 py-3 rounded-xl text-sm font-semibold transition-colors">
            Sign In
          </Link>
          <Link href="/register" className="bg-zinc-800 hover:bg-zinc-700 px-6 py-3 rounded-xl text-sm font-semibold transition-colors">
            Create Account
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
