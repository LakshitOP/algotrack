'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { submissions as submissionsApi, type SubmissionsResponse } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { ChevronLeft, ChevronRight, Filter } from 'lucide-react';
import Link from 'next/link';

const STATUS_STYLES: Record<string, string> = {
  ACCEPTED: 'bg-green-500/20 text-green-400 border-green-500/30',
  WRONG_ANSWER: 'bg-red-500/20 text-red-400 border-red-500/30',
  TIME_LIMIT_EXCEEDED: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  RUNTIME_ERROR: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  COMPILATION_ERROR: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
};

const DIFFICULTY_STYLES: Record<string, string> = {
  EASY: 'text-green-400',
  MEDIUM: 'text-amber-400',
  HARD: 'text-red-400',
};

const PLATFORMS = ['ALL', 'CODEFORCES', 'LEETCODE', 'CODECHEF', 'ATCODER', 'GEEKSFORGEEKS', 'CSES'];
const STATUSES = ['ALL', 'ACCEPTED', 'WRONG_ANSWER', 'TIME_LIMIT_EXCEEDED'];

export default function SubmissionsPage() {
  const { token } = useAuth();
  const [data, setData] = useState<SubmissionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [platform, setPlatform] = useState('ALL');
  const [status, setStatus] = useState('ALL');

  const fetchData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await submissionsApi.list(token, {
        page,
        limit: 20,
        platform: platform !== 'ALL' ? platform : undefined,
        status: status !== 'ALL' ? status : undefined,
      });
      setData(res);
    } catch {}
    finally { setLoading(false); }
  }, [token, page, platform, status]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const formatStatus = (s: string) =>
    s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Submissions</h1>
          <p className="text-zinc-500 text-sm mt-1">
            {data ? `${data.pagination.total.toLocaleString()} total submissions` : 'Loading…'}
          </p>
        </div>
        <Link
          href="/profile"
          className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
        >
          + Log Manual
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <Filter className="w-4 h-4 text-zinc-500" />
        <div className="flex gap-1 bg-zinc-900 border border-zinc-800 rounded-lg p-1">
          {PLATFORMS.map((p) => (
            <button
              key={p}
              onClick={() => { setPlatform(p); setPage(1); }}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                platform === p ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {p === 'ALL' ? 'All' : p}
            </button>
          ))}
        </div>
        <div className="flex gap-1 bg-zinc-900 border border-zinc-800 rounded-lg p-1">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => { setStatus(s); setPage(1); }}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                status === s ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {s === 'ALL' ? 'All' : formatStatus(s)}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-500 text-xs uppercase tracking-wide">
                <th className="text-left px-5 py-4">Problem</th>
                <th className="text-left px-4 py-4">Platform</th>
                <th className="text-left px-4 py-4">Difficulty</th>
                <th className="text-left px-4 py-4">Status</th>
                <th className="text-left px-4 py-4">Tags</th>
                <th className="text-left px-4 py-4">Date</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(10)].map((_, i) => (
                  <tr key={i} className="border-b border-zinc-800/50">
                    <td colSpan={6} className="px-5 py-4">
                      <div className="h-4 bg-zinc-800 rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : data?.submissions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-zinc-600">
                    No submissions found. Sync your platforms or adjust filters.
                  </td>
                </tr>
              ) : (
                data?.submissions.map((sub) => (
                  <motion.tr
                    key={sub.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="border-b border-zinc-800/50 hover:bg-zinc-800/20 transition-colors"
                  >
                    <td className="px-5 py-3.5 font-medium max-w-[240px] truncate">
                      {sub.problemName}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-xs bg-zinc-800 border border-zinc-700 px-2 py-1 rounded-md text-zinc-300">
                        {sub.platform}
                      </span>
                    </td>
                    <td className={`px-4 py-3.5 font-medium ${DIFFICULTY_STYLES[sub.difficulty] ?? 'text-zinc-400'}`}>
                      {isNaN(Number(sub.difficulty)) ? sub.difficulty : `CF ${sub.difficulty}`}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`text-xs border px-2 py-1 rounded-md ${STATUS_STYLES[sub.status] ?? 'bg-zinc-800 text-zinc-400 border-zinc-700'}`}>
                        {formatStatus(sub.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex gap-1 flex-wrap">
                        {sub.topics.slice(0, 2).map((t) => (
                          <span key={t} className="text-xs bg-blue-500/10 border border-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded">
                            {t}
                          </span>
                        ))}
                        {sub.topics.length > 2 && (
                          <span className="text-xs text-zinc-600">+{sub.topics.length - 2}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-zinc-500 text-xs">
                      {new Date(sub.submittedAt).toLocaleDateString('en-IN', {
                        day: '2-digit', month: 'short', year: 'numeric'
                      })}
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data && data.pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-zinc-800">
            <span className="text-xs text-zinc-500">
              Page {data.pagination.page} of {data.pagination.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(data.pagination.totalPages, p + 1))}
                disabled={page === data.pagination.totalPages}
                className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
