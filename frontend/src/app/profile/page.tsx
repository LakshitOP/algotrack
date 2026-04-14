'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { users as usersApi } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { RefreshCw, Unlink, Trophy, Zap } from 'lucide-react';

const PLATFORMS = [
  { id: 'CODEFORCES', name: 'Codeforces', icon: '⚡' },
  { id: 'LEETCODE', name: 'LeetCode', icon: '🧩' },
  { id: 'CODECHEF', name: 'CodeChef', icon: '👨‍🍳' },
  { id: 'ATCODER', name: 'AtCoder', icon: '🏆' },
  { id: 'GEEKSFORGEEKS', name: 'GeeksForGeeks', icon: '🌱' },
  { id: 'CSES', name: 'CSES', icon: '📐' },
];

const SKILL_GRADIENT: Record<string, string> = {
  BEGINNER: 'from-zinc-600 to-zinc-500',
  INTERMEDIATE: 'from-blue-600 to-blue-400',
  ADVANCED: 'from-purple-600 to-purple-400',
  EXPERT: 'from-amber-500 to-yellow-400',
};

export default function ProfilePage() {
  const { user, token, refreshUser } = useAuth();
  const [linking, setLinking] = useState<string | null>(null);
  const [usernames, setUsernames] = useState<Record<string, string>>({});
  const [syncing, setSyncing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});


  const handleLink = async (platformId: string) => {
    const username = usernames[platformId]?.trim();
    if (!username || !token) return;
    setLinking(platformId);
    setErrors((p) => ({ ...p, [platformId]: '' }));
    try {
      await usersApi.linkPlatform(token, { platform: platformId, platformUsername: username });
      await refreshUser();
      setUsernames((p) => ({ ...p, [platformId]: '' }));
    } catch {
      setErrors((p) => ({ ...p, [platformId]: 'Failed to link. Check the username.' }));
    } finally {
      setLinking(null);
    }
  };

  const handleUnlink = async (platformId: string) => {
    if (!token) return;
    try {
      await usersApi.unlinkPlatform(token, platformId);
      await refreshUser();
    } catch {}
  };

  const handleSync = async () => {
    if (!token) return;
    setSyncing(true);
    try {
      await usersApi.sync(token);
      setTimeout(async () => {
        await refreshUser();
        setSyncing(false);
      }, 4000);
    } catch { setSyncing(false); }
  };

  if (!user) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <p className="text-zinc-500">Please sign in to view your profile.</p>
    </div>
  );

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
        <p className="text-zinc-500 text-sm mt-1">Manage your account and platform connections</p>
      </div>

      {/* User card */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6"
      >
        <div className="flex items-start gap-5">
          <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${SKILL_GRADIENT[user.skillLevel] ?? SKILL_GRADIENT.BEGINNER} flex items-center justify-center text-2xl font-bold shadow-lg`}>
            {user.fullName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold">{user.fullName}</h2>
            <p className="text-zinc-400 text-sm">{user.email}</p>
            <div className="flex items-center gap-4 mt-2">
              <span className="flex items-center gap-1.5 text-sm">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span className="font-semibold">{user.globalRating.toLocaleString()}</span>
                <span className="text-zinc-500">rating</span>
              </span>
              <span className={`text-sm font-semibold px-2 py-0.5 rounded-full bg-gradient-to-r ${SKILL_GRADIENT[user.skillLevel]} bg-clip-text text-transparent border border-zinc-700`}>
                {user.skillLevel}
              </span>
            </div>
          </div>
          <button
            onClick={handleSync}
            disabled={syncing}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-xl text-sm font-medium transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing…' : 'Sync All'}
          </button>
        </div>
      </motion.div>

      {/* Platform connections */}
      <div>
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5 text-blue-400" />
          Platform Connections
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PLATFORMS.map((platform) => {
            const linked = user.profiles.find((p) => p.platform === platform.id);
            const isLinked = !!linked;

            return (
              <motion.div
                key={platform.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`bg-zinc-900/60 border rounded-xl p-4 transition-all ${
                  isLinked ? 'border-blue-500/30' : 'border-zinc-800'
                }`}
              >
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-xl">{platform.icon}</span>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{platform.name}</p>
                    {isLinked && (
                      <p className="text-xs text-zinc-400">@{linked.platformUsername}</p>
                    )}
                  </div>
                  {isLinked && (
                    <button
                      onClick={() => handleUnlink(platform.id)}
                      className="p-1.5 rounded-lg text-zinc-600 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                      <Unlink className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {!isLinked && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter username"
                      value={usernames[platform.id] || ''}
                      onChange={(e) =>
                        setUsernames((p) => ({ ...p, [platform.id]: e.target.value }))
                      }
                      onKeyDown={(e) => { if (e.key === 'Enter') handleLink(platform.id); }}
                      className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs placeholder-zinc-600 focus:outline-none focus:border-blue-500 transition-colors"
                    />
                    <button
                      onClick={() => handleLink(platform.id)}
                      disabled={linking === platform.id || !usernames[platform.id]?.trim()}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 rounded-lg text-xs font-semibold transition-colors"
                    >
                      {linking === platform.id ? '…' : 'Link'}
                    </button>
                  </div>
                )}

                {errors[platform.id] && (
                  <p className="text-red-400 text-xs mt-1">{errors[platform.id]}</p>
                )}

                {isLinked && (
                  <div className="text-xs text-zinc-600 mt-1">
                    Last synced: {new Date(linked.lastSyncedAt).toLocaleDateString()}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
