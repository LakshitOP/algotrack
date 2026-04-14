'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { contests as contestsApi, type Contest } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { ExternalLink, Trophy, Clock, CheckCircle2 } from 'lucide-react';

const PLATFORM_COLORS: Record<string, string> = {
  CODEFORCES: 'bg-red-500/20 text-red-400 border-red-500/30',
  LEETCODE: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  CODECHEF: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  ATCODER: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  DEFAULT: 'bg-zinc-700/20 text-zinc-400 border-zinc-600/30',
};

function ContestCard({ contest }: { contest: Contest }) {
  const isLive =
    new Date(contest.startTime) <= new Date() && new Date(contest.endTime) >= new Date();
  const platformStyle = PLATFORM_COLORS[contest.platform] ?? PLATFORM_COLORS.DEFAULT;
  const duration = Math.round(
    (new Date(contest.endTime).getTime() - new Date(contest.startTime).getTime()) / 3600000
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-zinc-900/60 border rounded-xl p-5 hover:bg-zinc-900 transition-colors ${
        isLive ? 'border-green-500/40' : 'border-zinc-800'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <span className={`text-xs border px-2 py-0.5 rounded-full ${platformStyle}`}>
              {contest.platform}
            </span>
            {isLive && (
              <span className="flex items-center gap-1 text-xs text-green-400">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                Live
              </span>
            )}
            {contest.participated && (
              <span className="flex items-center gap-1 text-xs text-blue-400">
                <CheckCircle2 className="w-3 h-3" />
                Participated
              </span>
            )}
          </div>
          <h3 className="font-semibold text-sm mb-2 leading-snug">{contest.name}</h3>
          <div className="flex items-center gap-4 text-xs text-zinc-500">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {new Date(contest.startTime).toLocaleString('en-IN', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
            <span>{duration}h duration</span>
          </div>
          {contest.myResult && (
            <div className="mt-2 flex gap-3 text-xs">
              {contest.myResult.rank && (
                <span className="text-amber-400 flex items-center gap-1">
                  <Trophy className="w-3 h-3" /> Rank #{contest.myResult.rank}
                </span>
              )}
              <span className={contest.myResult.ratingDelta >= 0 ? 'text-green-400' : 'text-red-400'}>
                {contest.myResult.ratingDelta >= 0 ? '+' : ''}{contest.myResult.ratingDelta} rating
              </span>
              <span className="text-zinc-500">{contest.myResult.problemsSolved} solved</span>
            </div>
          )}
        </div>
        <a
          href={contest.url}
          target="_blank"
          rel="noopener noreferrer"
          className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors shrink-0"
        >
          <ExternalLink className="w-3.5 h-3.5 text-zinc-400" />
        </a>
      </div>
    </motion.div>
  );
}

export default function ContestsPage() {
  const { token } = useAuth();
  const [upcoming, setUpcoming] = useState<Contest[]>([]);
  const [past, setPast] = useState<Contest[]>([]);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      contestsApi.list(token, 'upcoming'),
      contestsApi.list(token, 'past'),
    ]).then(([u, p]) => {
      setUpcoming(u);
      setPast(p);
    }).finally(() => setLoading(false));
  }, [token]);

  const displayed = tab === 'upcoming' ? upcoming : past;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Contests</h1>
          <p className="text-zinc-500 text-sm mt-1">Track upcoming events and your past participation</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-zinc-900 border border-zinc-800 rounded-xl p-1 w-fit">
        {(['upcoming', 'past'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
              tab === t ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {t} {t === 'upcoming' ? `(${upcoming.length})` : `(${past.length})`}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 bg-zinc-800 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : displayed.length === 0 ? (
        <div className="text-center py-16 text-zinc-600">
          {tab === 'upcoming'
            ? 'No upcoming contests. Check back soon!'
            : 'No past contests logged yet.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {displayed.map((c) => (
            <ContestCard key={c.id} contest={c} />
          ))}
        </div>
      )}
    </div>
  );
}
