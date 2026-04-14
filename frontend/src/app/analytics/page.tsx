'use client';

import { useEffect, useState } from 'react';
import { analytics as analyticsApi, type TopicsData, type AccuracyData } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown } from 'lucide-react';

export default function AnalyticsPage() {
  const { token } = useAuth();
  const [topics, setTopics] = useState<TopicsData | null>(null);
  const [accuracy, setAccuracy] = useState<AccuracyData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    Promise.all([analyticsApi.topics(token), analyticsApi.accuracy(token)])
      .then(([t, a]) => { setTopics(t); setAccuracy(a); })
      .finally(() => setLoading(false));
  }, [token]);

  const accuracyPieData = accuracy
    ? [
        { name: 'Accepted', value: accuracy.accepted, color: '#22c55e' },
        { name: 'Wrong Answer', value: accuracy.wrongAnswer, color: '#ef4444' },
        { name: 'TLE', value: accuracy.timeLimitExceeded, color: '#f59e0b' },
        {
          name: 'Other',
          value: accuracy.total - accuracy.accepted - accuracy.wrongAnswer - accuracy.timeLimitExceeded,
          color: '#71717a',
        },
      ].filter((d) => d.value > 0)
    : [];

  const topicBarData = topics?.all
    .slice(0, 12)
    .map((t) => ({ topic: t.topic.length > 14 ? t.topic.slice(0, 14) + '…' : t.topic, accuracy: t.accuracy })) ?? [];

  if (loading) return (
    <div className="space-y-6 animate-pulse">
      <div className="h-10 bg-zinc-800 rounded-lg w-48" />
      <div className="grid grid-cols-2 gap-6">
        <div className="h-80 bg-zinc-800 rounded-xl" />
        <div className="h-80 bg-zinc-800 rounded-xl" />
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
        <p className="text-zinc-500 text-sm mt-1">Deep dive into your performance patterns</p>
      </div>

      {/* Accuracy overview */}
      {accuracy && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Submissions', val: accuracy.total, color: 'text-white' },
            { label: 'Accepted', val: accuracy.accepted, color: 'text-green-400' },
            { label: 'Wrong Answer', val: accuracy.wrongAnswer, color: 'text-red-400' },
            { label: 'Accuracy', val: `${accuracy.accuracy}%`, color: 'text-blue-400' },
          ].map((item) => (
            <Card key={item.label}>
              <CardContent className="pt-5">
                <p className="text-xs text-zinc-500 mb-1">{item.label}</p>
                <p className={`text-2xl font-bold ${item.color}`}>{item.val}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Topic accuracy bar chart */}
        <Card>
          <CardHeader>
            <CardTitle>Topic Accuracy</CardTitle>
          </CardHeader>
          <CardContent>
            {topicBarData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart data={topicBarData} layout="vertical">
                    <XAxis type="number" domain={[0, 100]} stroke="#52525b" fontSize={10} tickLine={false} />
                    <YAxis dataKey="topic" type="category" stroke="#52525b" fontSize={9} width={90} tickLine={false} axisLine={false} />
                    <Tooltip
                      formatter={(v) => [`${v}%`, 'Accuracy']}
                      contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '8px' }}
                    />
                    <Bar dataKey="accuracy" radius={[0, 4, 4, 0]}>
                      {topicBarData.map((entry, i) => (
                        <Cell
                          key={i}
                          fill={entry.accuracy >= 70 ? '#22c55e' : entry.accuracy >= 45 ? '#3b82f6' : '#ef4444'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-zinc-600 text-sm">
                No topic data yet
              </div>
            )}
          </CardContent>
        </Card>

        {/* Accuracy pie */}
        <Card>
          <CardHeader>
            <CardTitle>Verdict Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {accuracyPieData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <PieChart>
                    <Pie
                      data={accuracyPieData}
                      cx="50%"
                      cy="45%"
                      innerRadius="45%"
                      outerRadius="70%"
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {accuracyPieData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '8px' }}
                    />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px', color: '#a1a1aa' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-zinc-600 text-sm">
                No verdict data yet
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Weak / Strong topics */}
      {topics && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-400">
                <TrendingDown className="w-4 h-4" /> Weak Topics
              </CardTitle>
            </CardHeader>
            <CardContent>
              {topics.weak.length > 0 ? (
                <div className="space-y-2">
                  {topics.weak.map((t) => (
                    <div key={t.topic} className="flex items-center justify-between">
                      <span className="text-sm">{t.topic}</span>
                      <div className="flex items-center gap-3">
                        <div className="w-24 bg-zinc-800 rounded-full h-1.5">
                          <div className="bg-red-500 h-1.5 rounded-full" style={{ width: `${t.accuracy}%` }} />
                        </div>
                        <span className="text-xs text-zinc-500 w-8 text-right">{t.accuracy}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-zinc-600 text-sm">No weak topics found. Keep it up!</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-400">
                <TrendingUp className="w-4 h-4" /> Strong Topics
              </CardTitle>
            </CardHeader>
            <CardContent>
              {topics.strong.length > 0 ? (
                <div className="space-y-2">
                  {topics.strong.map((t) => (
                    <div key={t.topic} className="flex items-center justify-between">
                      <span className="text-sm">{t.topic}</span>
                      <div className="flex items-center gap-3">
                        <div className="w-24 bg-zinc-800 rounded-full h-1.5">
                          <div className="bg-green-500 h-1.5 rounded-full" style={{ width: `${t.accuracy}%` }} />
                        </div>
                        <span className="text-xs text-zinc-500 w-8 text-right">{t.accuracy}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-zinc-600 text-sm">Solve more problems to identify strengths.</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
