import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  BarChart, Bar,
} from 'recharts';
import { ArrowLeft, Target, TrendingUp, Brain, AlertTriangle } from 'lucide-react';
import { studentAPI } from '../services/api';

const tabs = ['Overview', 'By Subject', 'Weak Areas', 'Progress Trend'];

export default function AnalyticsPage() {
  const [tab, setTab] = useState(0);
  const nav = useNavigate();

  const { data: overview } = useQuery({ queryKey: ['analyticsOverview'], queryFn: () => studentAPI.getAnalyticsOverview().then(r => r.data) });
  const { data: topics } = useQuery({ queryKey: ['analyticsTopics'], queryFn: () => studentAPI.getTopicAnalytics().then(r => r.data) });
  const { data: readiness } = useQuery({ queryKey: ['readiness'], queryFn: () => studentAPI.getReadiness().then(r => r.data) });
  const { data: movingAvg } = useQuery({ queryKey: ['movingAvg'], queryFn: () => studentAPI.getMovingAverage().then(r => r.data) });
  const { data: weakAreas } = useQuery({ queryKey: ['weakAreas'], queryFn: () => studentAPI.getWeakAreas().then(r => r.data) });

  const getScoreColor = (s: number) => s >= 75 ? 'text-success' : s >= 50 ? 'text-warning' : 'text-danger';
  const getStatusBadge = (label: string) => {
    const cls = label === 'IMPROVING' ? 'bg-success/20 text-success' : label === 'DECLINING' ? 'bg-danger/20 text-danger' : 'bg-slate-500/20 text-slate-400';
    return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>{label}</span>;
  };

  return (
    <div className="min-h-screen bg-surface-1 p-6">
      <div className="max-w-6xl mx-auto">
        <button onClick={() => nav('/dashboard')} className="flex items-center gap-2 text-slate-400 hover:text-white text-sm mb-4">
          <ArrowLeft className="w-4 h-4" /> Dashboard
        </button>
        <h1 className="text-3xl font-bold mb-6">Analytics</h1>

        {/* Tabs */}
        <div className="flex gap-1 glass p-1.5 rounded-xl mb-8 w-fit">
          {tabs.map((t, i) => (
            <button key={t} onClick={() => setTab(i)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${i === tab ? 'bg-brand-500 text-white' : 'text-slate-400 hover:text-white'}`}>
              {t}
            </button>
          ))}
        </div>

        {/* Overview */}
        {tab === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Avg Score', value: `${overview?.avgScore || 0}%`, icon: Target, color: 'text-brand-400' },
                { label: 'Total Sessions', value: overview?.totalSessions || 0, icon: Brain, color: 'text-info' },
                { label: 'Topics Mastered', value: overview?.topicsMastered || 0, icon: TrendingUp, color: 'text-success' },
                { label: 'Weak Topics', value: overview?.weakCount || 0, icon: AlertTriangle, color: 'text-danger' },
              ].map(s => (
                <div key={s.label} className="stat-card">
                  <s.icon className={`w-5 h-5 ${s.color}`} />
                  <p className="text-2xl font-bold">{s.value}</p>
                  <p className="text-xs text-slate-500">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* Radar */}
              <div className="glass p-6">
                <h3 className="font-semibold mb-4">Readiness by Subject</h3>
                {readiness && readiness.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <RadarChart data={readiness}>
                      <PolarGrid stroke="#334155" />
                      <PolarAngleAxis dataKey="subjectName" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar dataKey="readinessScore" stroke="#6366f1" fill="#6366f1" fillOpacity={0.3} />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : <p className="text-slate-500 text-sm text-center py-12">No readiness data yet</p>}
              </div>

              {/* Score trend */}
              <div className="glass p-6">
                <h3 className="font-semibold mb-4">Score Trend</h3>
                {movingAvg && movingAvg.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={movingAvg.slice(-20)}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="attemptNumber" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <Tooltip contentStyle={{ background: '#1a1f2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }} />
                      <Line type="monotone" dataKey="scorePct" stroke="#6366f1" dot={false} strokeWidth={2} />
                      <Line type="monotone" dataKey="ma3" stroke="#06b6d4" dot={false} strokeDasharray="4 4" />
                    </LineChart>
                  </ResponsiveContainer>
                ) : <p className="text-slate-500 text-sm text-center py-12">No session data yet</p>}
              </div>
            </div>
          </motion.div>
        )}

        {/* By Subject */}
        {tab === 1 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {topics && topics.length > 0 ? (
              <>
                <div className="glass p-6 mb-6">
                  <h3 className="font-semibold mb-4">Avg Score by Topic</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={topics.slice(0, 15)}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="topicName" tick={{ fill: '#94a3b8', fontSize: 10 }} angle={-20} textAnchor="end" height={60} />
                      <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <Tooltip contentStyle={{ background: '#1a1f2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }} />
                      <Bar dataKey="avgScore" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="glass overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-surface-3/50">
                      <tr>
                        {['Topic', 'Subject', 'Avg Score', 'Best', 'MA(3)', 'Readiness', 'Status'].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-xs text-slate-400 font-medium">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {topics.map((t: any, i: number) => (
                        <tr key={i} className="border-t border-white/5 hover:bg-white/[0.02]">
                          <td className="px-4 py-3 font-medium">{t.topicName}</td>
                          <td className="px-4 py-3 text-slate-400">{t.subjectName}</td>
                          <td className={`px-4 py-3 font-bold ${getScoreColor(t.avgScore)}`}>{t.avgScore}%</td>
                          <td className="px-4 py-3">{t.bestScore}%</td>
                          <td className="px-4 py-3">{t.movingAvg3}%</td>
                          <td className="px-4 py-3">{t.readinessScore}</td>
                          <td className="px-4 py-3">{getStatusBadge(t.improvementLabel)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : <p className="text-slate-500 text-center py-12">No topic data yet. Start practicing!</p>}
          </motion.div>
        )}

        {/* Weak Areas */}
        {tab === 2 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {weakAreas && weakAreas.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-4">
                {weakAreas.map((w: any, i: number) => (
                  <div key={i} className="glass p-6">
                    <h4 className="font-semibold mb-1">{w.topicName}</h4>
                    <p className="text-xs text-slate-500 mb-4">{w.subjectName}</p>
                    <div className="flex items-end gap-4 mb-3">
                      <div className="relative w-20 h-20">
                        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                          <circle cx="50" cy="50" r="42" fill="none" stroke="#232a3b" strokeWidth="8" />
                          <circle cx="50" cy="50" r="42" fill="none" stroke="#f43f5e" strokeWidth="8"
                            strokeDasharray={`${w.avgScore * 2.64} 264`} strokeLinecap="round" />
                        </svg>
                        <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-danger">{w.avgScore}%</span>
                      </div>
                      <div className="flex-1 space-y-1">
                        <p className="text-xs text-slate-400">MA(3): <span className="text-white">{w.movingAvg3}%</span></p>
                        <p className="text-xs text-slate-400">Attempts: <span className="text-white">{w.totalAttempts}</span></p>
                        <p className="text-xs text-slate-400">Improvement: <span className={w.improvementRate >= 0 ? 'text-success' : 'text-danger'}>
                          {w.improvementRate >= 0 ? '+' : ''}{w.improvementRate}%
                        </span></p>
                      </div>
                    </div>
                    <button onClick={() => nav('/practice')} className="btn-primary w-full text-sm !py-2">Practice This Topic</button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <p className="text-4xl mb-4">🎉</p>
                <h3 className="text-xl font-bold mb-2">No Weak Areas!</h3>
                <p className="text-slate-400">Great job! All your topics are above 50%.</p>
              </div>
            )}
          </motion.div>
        )}

        {/* Progress Trend */}
        {tab === 3 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass p-6">
            <h3 className="font-semibold mb-4">Score Progression Over Time</h3>
            {movingAvg && movingAvg.length > 0 ? (
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={movingAvg}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="attemptNumber" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#1a1f2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }} />
                  <Line type="monotone" dataKey="scorePct" stroke="#6366f1" name="Score" strokeWidth={2} dot={{ r: 3, fill: '#6366f1' }} />
                  <Line type="monotone" dataKey="ma3" stroke="#06b6d4" name="MA(3)" strokeDasharray="5 5" dot={false} />
                  <Line type="monotone" dataKey="ma5" stroke="#10b981" name="MA(5)" strokeDasharray="3 3" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : <p className="text-slate-500 text-center py-12">No progress data yet</p>}
          </motion.div>
        )}
      </div>
    </div>
  );
}
