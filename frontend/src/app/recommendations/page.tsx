'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { recommendations as recApi, type RecommendationsData, type DailyPlan, type RecommendedProblem } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { ExternalLink, RefreshCw, RotateCcw, Sparkles, Calendar } from 'lucide-react';
import Link from 'next/link';

const DIFFICULTY_STYLES: Record<string, string> = {
  EASY: 'text-green-400 bg-green-500/10 border-green-500/20',
  MEDIUM: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  HARD: 'text-red-400 bg-red-500/10 border-red-500/20',
};

function ProblemCard({ rec, index }: { rec: RecommendedProblem; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 hover:bg-zinc-900 hover:border-zinc-700 transition-all group"
    >
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="text-xs bg-zinc-800 border border-zinc-700 px-2 py-0.5 rounded-full text-zinc-300">
              {rec.platform}
            </span>
            <span className={`text-xs border px-2 py-0.5 rounded-full ${DIFFICULTY_STYLES[rec.difficulty] ?? 'text-zinc-400 bg-zinc-800 border-zinc-700'}`}>
              {isNaN(Number(rec.difficulty)) ? rec.difficulty : `CF ${rec.difficulty}`}
            </span>
            {rec.type === 'retry' && (
              <span className="flex items-center gap-1 text-xs text-orange-400 bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded-full">
                <RotateCcw className="w-2.5 h-2.5" /> Retry
              </span>
            )}
            {rec.type === 'new' && (
              <span className="flex items-center gap-1 text-xs text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded-full">
                <Sparkles className="w-2.5 h-2.5" /> New
              </span>
            )}
          </div>
          <h3 className="font-semibold text-sm mb-1 leading-snug">{rec.problemName}</h3>
          <p className="text-xs text-zinc-500 mb-2">{rec.reason}</p>
          <div className="flex gap-1 flex-wrap">
            {rec.topics.slice(0, 3).map((t: string) => (
              <span key={t} className="text-xs bg-blue-500/10 border border-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded">
                {t}
              </span>
            ))}
          </div>
        </div>
        {rec.url && rec.url !== '#' && (
          <a
            href={rec.url}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-lg bg-zinc-800 hover:bg-blue-600 transition-colors shrink-0 opacity-0 group-hover:opacity-100"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </motion.div>
  );
}

export default function RecommendationsPage() {
  const { token } = useAuth();
  const [data, setData] = useState<RecommendationsData | null>(null);
  const [plan, setPlan] = useState<DailyPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'recommended' | 'daily'>('recommended');

  const fetchData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [rec, daily] = await Promise.all([
        recApi.get(token),
        recApi.dailyPlan(token),
      ]);
      setData(rec);
      setPlan(daily);
    } catch {}
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Recommendations</h1>
          <p className="text-zinc-500 text-sm mt-1">
            Personalized problems based on your weak topics — mix of retries and new challenges
          </p>
        </div>
        <button
          onClick={fetchData}
          className="flex items-center gap-2 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Weak topics banner */}
      {data && data.weakTopics.length > 0 && (
        <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-4">
          <p className="text-sm font-medium text-red-400 mb-2">⚠️ Topics to improve</p>
          <div className="flex flex-wrap gap-2">
            {data.weakTopics.map((t) => (
              <span key={t.topic} className="text-xs bg-red-500/10 border border-red-500/30 text-red-300 px-2 py-1 rounded-full">
                {t.topic} — {t.accuracy}%
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-zinc-900 border border-zinc-800 rounded-xl p-1 w-fit">
        <button
          onClick={() => setTab('recommended')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'recommended' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Recommended ({data?.recommendations.length ?? 0})
        </button>
        <button
          onClick={() => setTab('daily')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'daily' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          Daily Plan
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-28 bg-zinc-800 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : tab === 'recommended' ? (
        data?.recommendations.length === 0 ? (
          <div className="text-center py-16 space-y-3">
            <p className="text-zinc-500">No recommendations yet.</p>
            <p className="text-zinc-600 text-sm">Sync your platforms and solve more problems to get personalized suggestions.</p>
            <Link href="/profile" className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg text-sm font-medium transition-colors mt-2">
              Connect Platforms
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {data?.recommendations.map((rec, i) => (
              <ProblemCard key={rec.problemId} rec={rec} index={i} />
            ))}
          </div>
        )
      ) : (
        // Daily plan
        <div className="space-y-6">
          {plan && (
            <>
              {plan.easy.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-green-400 mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-400" /> Easy ({plan.easy.length})
                  </h3>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {plan.easy.map((p, i) => <ProblemCard key={p.problemId} rec={p} index={i} />)}
                  </div>
                </div>
              )}
              {plan.medium.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-amber-400 mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-400" /> Medium ({plan.medium.length})
                  </h3>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {plan.medium.map((p, i) => <ProblemCard key={p.problemId} rec={p} index={i} />)}
                  </div>
                </div>
              )}
              {plan.hard.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-red-400 mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-red-400" /> Hard ({plan.hard.length})
                  </h3>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {plan.hard.map((p, i) => <ProblemCard key={p.problemId} rec={p} index={i} />)}
                  </div>
                </div>
              )}
              {plan.easy.length === 0 && plan.medium.length === 0 && plan.hard.length === 0 && (
                <div className="text-center py-12 text-zinc-600">No daily plan generated yet. Sync your data first.</div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
