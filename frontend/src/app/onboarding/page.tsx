'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Zap, CheckCircle2, ArrowRight, SkipForward } from 'lucide-react';
import { users as usersApi } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

const PLATFORMS = [
  {
    id: 'CODEFORCES',
    name: 'Codeforces',
    color: 'from-red-500/20 to-transparent',
    border: 'border-red-500/30',
    icon: '⚡',
    placeholder: 'e.g. tourist',
  },
  {
    id: 'LEETCODE',
    name: 'LeetCode',
    color: 'from-amber-500/20 to-transparent',
    border: 'border-amber-500/30',
    icon: '🧩',
    placeholder: 'e.g. neal_wu',
  },
  {
    id: 'CODECHEF',
    name: 'CodeChef',
    color: 'from-orange-500/20 to-transparent',
    border: 'border-orange-500/30',
    icon: '👨‍🍳',
    placeholder: 'e.g. gennady.korotkevich',
  },
  {
    id: 'ATCODER',
    name: 'AtCoder',
    color: 'from-blue-500/20 to-transparent',
    border: 'border-blue-500/30',
    icon: '🏆',
    placeholder: 'e.g. tourist',
  },
  {
    id: 'GEEKSFORGEEKS',
    name: 'GeeksForGeeks',
    color: 'from-green-500/20 to-transparent',
    border: 'border-green-500/30',
    icon: '🌱',
    placeholder: 'GFG username',
  },
  {
    id: 'CSES',
    name: 'CSES',
    color: 'from-purple-500/20 to-transparent',
    border: 'border-purple-500/30',
    icon: '📐',
    placeholder: 'CSES username',
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { token, refreshUser } = useAuth();
  const [usernames, setUsernames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [linked, setLinked] = useState<Set<string>>(new Set());
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleConnect = async (platformId: string) => {
    const username = usernames[platformId]?.trim();
    if (!username || !token) return;

    setErrors((prev) => ({ ...prev, [platformId]: '' }));
    setLoading(true);

    try {
      await usersApi.linkPlatform(token, { platform: platformId, platformUsername: username });
      setLinked((prev) => new Set([...prev, platformId]));
    } catch {
      setErrors((prev) => ({ ...prev, [platformId]: 'Failed to link. Try again.' }));
    } finally {
      setLoading(false);
    }
  };

  const handleFinish = async () => {
    await refreshUser();
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-6">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-blue-600/5 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl relative"
      >
        {/* Header */}
        <div className="text-center mb-10">
          <div className="flex justify-center mb-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/40">
              <Zap className="w-6 h-6 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold mb-2">Connect your platforms</h1>
          <p className="text-zinc-400">
            Link your accounts so we can aggregate your submissions and compute your real rating.
            <br />
            You can connect more later from your profile.
          </p>
        </div>

        {/* Platform cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          {PLATFORMS.map((platform) => {
            const isLinked = linked.has(platform.id);
            return (
              <motion.div
                key={platform.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className={`bg-gradient-to-br ${platform.color} border ${platform.border} rounded-2xl p-5 backdrop-blur-sm relative overflow-hidden transition-all
                  ${isLinked ? 'opacity-70' : ''}`}
              >
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-2xl">{platform.icon}</span>
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{platform.name}</p>
                  </div>
                  {isLinked && (
                    <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0" />
                  )}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder={platform.placeholder}
                    value={usernames[platform.id] || ''}
                    onChange={(e) =>
                      setUsernames((prev) => ({ ...prev, [platform.id]: e.target.value }))
                    }
                    disabled={isLinked}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleConnect(platform.id);
                    }}
                    className="flex-1 bg-black/40 border border-zinc-700 rounded-lg px-3 py-2 text-sm placeholder-zinc-600 focus:outline-none focus:border-blue-500 disabled:opacity-50 transition-colors"
                  />
                  {!isLinked && (
                    <button
                      onClick={() => handleConnect(platform.id)}
                      disabled={loading || !usernames[platform.id]?.trim()}
                      className="px-3 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 rounded-lg text-xs font-semibold transition-colors"
                    >
                      Link
                    </button>
                  )}
                </div>

                {errors[platform.id] && (
                  <p className="text-red-400 text-xs mt-1">{errors[platform.id]}</p>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <button
            onClick={handleFinish}
            className="flex items-center gap-2 text-zinc-500 hover:text-zinc-300 text-sm transition-colors"
          >
            <SkipForward className="w-4 h-4" />
            Skip for now
          </button>

          <button
            onClick={handleFinish}
            disabled={linked.size === 0}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 px-6 py-3 rounded-xl text-sm font-semibold transition-colors"
          >
            {linked.size > 0
              ? `Continue with ${linked.size} platform${linked.size > 1 ? 's' : ''}`
              : 'Connect at least one'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {linked.size > 0 && (
          <p className="text-center text-xs text-zinc-600 mt-4">
            ⚡ Your data will sync in the background after you continue
          </p>
        )}
      </motion.div>
    </div>
  );
}
