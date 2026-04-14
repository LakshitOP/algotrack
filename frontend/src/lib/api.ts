const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

interface ApiOptions {
  method?: HttpMethod;
  body?: unknown;
  token?: string | null;
  params?: Record<string, string | number | undefined>;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function buildUrl(path: string, params?: Record<string, string | number | undefined>): string {
  const url = new URL(`${BASE_URL}${path}`);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined) url.searchParams.set(k, String(v));
    });
  }
  return url.toString();
}

async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, token, params } = options;

  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(buildUrl(path, params), {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new ApiError(res.status, err.error || `HTTP ${res.status}`);
  }

  return res.json();
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const auth = {
  register: (data: { fullName: string; email: string; password: string }) =>
    apiFetch<{ userId: string; message: string }>('/api/auth/register', { method: 'POST', body: data }),

  login: (data: { email: string; password: string }) =>
    apiFetch<{ token: string; user: User }>('/api/auth/login', { method: 'POST', body: data }),

  googleUrl: () => `${BASE_URL}/api/auth/google`,
};

// ─── Users ────────────────────────────────────────────────────────────────────
export const users = {
  me: (token: string) => apiFetch<User>('/api/users/me', { token }),

  linkPlatform: (token: string, data: { platform: string; platformUsername: string }) =>
    apiFetch<{ message: string; profile: PlatformProfile }>('/api/users/platforms', {
      method: 'POST',
      body: data,
      token,
    }),

  unlinkPlatform: (token: string, platform: string) =>
    apiFetch<{ message: string }>(`/api/users/platforms/${platform}`, { method: 'DELETE', token }),

  sync: (token: string) =>
    apiFetch<{ message: string }>('/api/users/sync', { method: 'POST', token }),
};

// ─── Analytics ────────────────────────────────────────────────────────────────
export const analytics = {
  dashboard: (token: string) => apiFetch<DashboardData>('/api/analytics/dashboard', { token }),
  topics: (token: string) => apiFetch<TopicsData>('/api/analytics/topics', { token }),
  accuracy: (token: string) => apiFetch<AccuracyData>('/api/analytics/accuracy', { token }),
  heatmap: (token: string) => apiFetch<HeatmapData>('/api/analytics/heatmap', { token }),
};

// ─── Submissions ──────────────────────────────────────────────────────────────
export const submissions = {
  list: (
    token: string,
    params?: { page?: number; limit?: number; platform?: string; status?: string; topic?: string }
  ) =>
    apiFetch<SubmissionsResponse>('/api/submissions', {
      token,
      params: params as Record<string, string | number | undefined>,
    }),

  logManual: (token: string, data: ManualSubmission) =>
    apiFetch<{ submission: Submission }>('/api/submissions/manual', {
      method: 'POST',
      body: data,
      token,
    }),
};

// ─── Contests ─────────────────────────────────────────────────────────────────
export const contests = {
  list: (token: string, type?: 'upcoming' | 'past') =>
    apiFetch<Contest[]>('/api/contests', { token, params: { type } }),

  participate: (
    token: string,
    contestId: string,
    data: { rank?: number; ratingDelta?: number; problemsSolved?: number }
  ) =>
    apiFetch<{ participation: ContestParticipation }>(`/api/contests/${contestId}/participate`, {
      method: 'POST',
      body: data,
      token,
    }),
};

// ─── Recommendations ──────────────────────────────────────────────────────────
export const recommendations = {
  get: (token: string) =>
    apiFetch<RecommendationsData>('/api/recommendations', { token }),

  dailyPlan: (token: string) =>
    apiFetch<DailyPlan>('/api/recommendations/daily-plan', { token }),
};

// ─── Types ────────────────────────────────────────────────────────────────────
export interface User {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  globalRating: number;
  skillLevel: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
  createdAt: string;
  profiles: PlatformProfile[];
}

export interface PlatformProfile {
  id: string;
  userId: string;
  platform: string;
  platformUsername: string;
  platformRating: number;
  lastSyncedAt: string;
}

export interface DashboardData {
  globalRating: number;
  skillLevel: string;
  problemsSolved: number;
  totalSubmissions: number;
  accuracy: number;
  streak: number;
  avgSolveTimeMs: number;
  difficultyDistribution: { difficulty: string; count: number }[];
  platformDistribution: { platform: string; count: number }[];
  topicStats: { topic: string; accepted: number; total: number; accuracy: number }[];
  ratingHistory: { date: string; rating: number }[];
}

export interface TopicsData {
  all: TopicStat[];
  weak: TopicStat[];
  strong: TopicStat[];
}

export interface TopicStat {
  topic: string;
  accepted: number;
  total: number;
  accuracy: number;
}

export interface AccuracyData {
  accepted: number;
  wrongAnswer: number;
  timeLimitExceeded: number;
  total: number;
  accuracy: number;
}

export interface Submission {
  id: string;
  platform: string;
  problemId: string;
  problemName: string;
  difficulty: string;
  topics: string[];
  status: string;
  language: string;
  executionTimeMs?: number;
  submittedAt: string;
}

export interface SubmissionsResponse {
  submissions: Submission[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface ManualSubmission {
  platform: string;
  problemId: string;
  problemName: string;
  difficulty: string;
  topics: string[];
  status: string;
  language: string;
  executionTimeMs?: number;
  timeTakenMins?: number;
}

export interface Contest {
  id: string;
  platform: string;
  name: string;
  startTime: string;
  endTime: string;
  url: string;
  participated: boolean;
  isUpcoming: boolean;
  myResult?: ContestParticipation;
}

export interface ContestParticipation {
  id: string;
  rank?: number;
  ratingDelta: number;
  problemsSolved: number;
}

export interface RecommendedProblem {
  problemId: string;
  problemName: string;
  platform: string;
  difficulty: string;
  topics: string[];
  type: 'retry' | 'new';
  reason: string;
  url?: string;
}

export interface RecommendationsData {
  recommendations: RecommendedProblem[];
  weakTopics: TopicStat[];
  strongTopics: TopicStat[];
}

export interface DailyPlan {
  easy: RecommendedProblem[];
  medium: RecommendedProblem[];
  hard: RecommendedProblem[];
}

export interface HeatmapEntry {
  date: string;
  count: number;
}

export interface HeatmapData {
  heatmap: HeatmapEntry[];
  stats: {
    totalSolved: number;
    lastYearSolved: number;
    lastMonthSolved: number;
    maxStreak: number;
    lastYearStreak: number;
    lastMonthStreak: number;
  };
}
