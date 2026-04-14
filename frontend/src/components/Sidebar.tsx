'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, User, Trophy, Code2, LineChart, Settings,
  Lightbulb, LogOut, RefreshCw, Zap
} from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { users as usersApi } from '@/lib/api';
import { useState } from 'react';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', href: '/' },
  { icon: User, label: 'Profile', href: '/profile' },
  { icon: Code2, label: 'Submissions', href: '/submissions' },
  { icon: Trophy, label: 'Contests', href: '/contests' },
  { icon: LineChart, label: 'Analytics', href: '/analytics' },
  { icon: Lightbulb, label: 'Recommendations', href: '/recommendations' },
  { icon: Settings, label: 'Settings', href: '/settings' },
];

const SKILL_COLORS: Record<string, string> = {
  BEGINNER: 'text-zinc-400',
  INTERMEDIATE: 'text-blue-400',
  ADVANCED: 'text-purple-400',
  EXPERT: 'text-amber-400',
};

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, token, logout } = useAuth();
  const [syncing, setSyncing] = useState(false);

  const handleSync = async () => {
    if (!token) return;
    setSyncing(true);
    try {
      await usersApi.sync(token);
      setTimeout(() => setSyncing(false), 3000);
    } catch {
      setSyncing(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <aside className="w-64 border-r border-zinc-800 bg-zinc-950/80 backdrop-blur-xl flex flex-col h-full z-20 shrink-0">
      {/* Logo */}
      <div className="p-6 border-b border-zinc-800/50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">CP Tracker</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link key={item.href} href={item.href} className="relative block">
              {isActive && (
                <motion.div
                  layoutId="active-nav-bg"
                  className="absolute inset-0 bg-zinc-800 rounded-md"
                  transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                />
              )}
              <div
                className={`relative flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
                  isActive ? 'text-white' : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/40'
                }`}
              >
                <item.icon className="w-4 h-4" />
                <span className="text-sm font-medium">{item.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div className="p-3 border-t border-zinc-800 space-y-1">
        {user && token && (
          <button
            onClick={handleSync}
            disabled={syncing}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/40 transition-colors text-sm"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin text-blue-400' : ''}`} />
            <span>{syncing ? 'Syncing…' : 'Sync Platforms'}</span>
          </button>
        )}

        {user ? (
          <>
            <div className="flex items-center gap-3 px-3 py-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-xs font-bold shrink-0">
                {user.fullName.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user.fullName}</p>
                <p className={`text-xs ${SKILL_COLORS[user.skillLevel] ?? 'text-zinc-500'}`}>
                  {user.skillLevel} · {user.globalRating.toLocaleString()} pts
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors text-sm"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </>
        ) : (
          <Link
            href="/login"
            className="flex items-center gap-3 px-3 py-2 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/40 transition-colors text-sm"
          >
            <User className="w-4 h-4" />
            <span>Sign In</span>
          </Link>
        )}
      </div>
    </aside>
  );
}
