import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import {
  Zap, Flame, BookOpen, Target, TrendingUp, Clock, ChevronRight,
  LayoutDashboard, Brain, BarChart3, Trophy, History, User, LogOut, Menu,
} from 'lucide-react';
import { studentAPI } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { useState } from 'react';

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  { label: 'Practice', icon: Brain, path: '/practice' },
  { label: 'Analytics', icon: BarChart3, path: '/analytics' },
  { label: 'Leaderboard', icon: Trophy, path: '/leaderboard' },
  { label: 'History', icon: History, path: '/history' },
  { label: 'Profile', icon: User, path: '/profile' },
];

const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.08 } } };
const fadeUp = { hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

export default function Dashboard() {
  const student = useAuthStore(s => s.student);
  const logout = useAuthStore(s => s.logout);
  const nav = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => studentAPI.getDashboard().then(r => r.data),
  });

  const overview = data?.overview;
  const recentSessions = data?.recentSessions || [];
  const weakAreas = data?.weakAreas || [];
  const subjectScores = data?.subjectScores || [];

  const xpLevel = Math.floor((student?.totalXp || 0) / 1000) + 1;
  const xpProgress = ((student?.totalXp || 0) % 1000) / 10;

  const getScoreColor = (score: number) => score >= 75 ? 'text-success' : score >= 50 ? 'text-warning' : 'text-danger';

  return (
    <div className="min-h-screen bg-surface-1 flex">
      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-surface-2 border-r border-white/5 flex flex-col
        transition-transform lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-5 border-b border-white/5">
          <div className="flex items-center gap-3 mb-5">
            <img src="/EVALIA.png" alt="Evalia" className="h-8 w-auto object-contain opacity-90" />
            <span className="text-lg font-bold tracking-wide">Evalia</span>
          </div>
          <div className="glass-sm p-3">
            <p className="text-sm font-semibold truncate">{student?.fullName}</p>
            <p className="text-xs text-slate-500">{student?.rollNumber}</p>
            <div className="flex items-center gap-2 mt-2">
              <Zap className="w-3.5 h-3.5 text-warning" />
              <span className="text-xs text-warning font-medium">{student?.totalXp || 0} XP</span>
              <span className="text-xs text-slate-600">·</span>
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              <span className="text-xs text-orange-400">{student?.streakDays || 0}</span>
            </div>
          </div>
        </div>
        <nav className="flex-1 py-4 px-3 space-y-1">
          {navItems.map(item => (
            <Link key={item.path} to={item.path} onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition-all
                ${item.path === '/dashboard' ? 'bg-brand-500/10 text-brand-400 font-medium' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
              <item.icon className="w-4.5 h-4.5" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-3 border-t border-white/5">
          <button onClick={() => { logout(); nav('/'); }}
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-slate-400 hover:text-danger w-full transition-all hover:bg-danger/10">
            <LogOut className="w-4.5 h-4.5" /> Logout
          </button>
        </div>
      </aside>

      {/* Overlay */}
      {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main */}
      <main className="flex-1 overflow-y-auto">
        <header className="sticky top-0 z-20 bg-surface-1/80 backdrop-blur-lg border-b border-white/5 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button className="lg:hidden" onClick={() => setSidebarOpen(true)}><Menu className="w-5 h-5" /></button>
            <h1 className="text-xl font-bold">Dashboard</h1>
          </div>
          <p className="text-sm text-slate-500 hidden sm:block">Level {xpLevel} · {xpProgress.toFixed(0)}% to next level</p>
        </header>

        <div className="p-6 max-w-7xl mx-auto">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
               {[1,2,3,4].map(i => <div key={i} className="skeleton h-32 rounded-2xl" />)}
            </div>
          ) : (
            <motion.div initial="hidden" animate="visible" variants={stagger}>
              {/* Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <motion.div variants={fadeUp} className="stat-card">
                  <div className="flex items-center gap-2 text-slate-400 text-sm"><Zap className="w-4 h-4 text-warning" /> Total XP</div>
                  <p className="text-3xl font-bold">{student?.totalXp || 0}</p>
                  <div className="h-1.5 bg-surface-3 rounded-full mt-1"><div className="h-full bg-warning rounded-full" style={{ width: `${xpProgress}%` }} /></div>
                </motion.div>
                <motion.div variants={fadeUp} className="stat-card">
                  <div className="flex items-center gap-2 text-slate-400 text-sm"><Flame className="w-4 h-4 text-orange-400" /> Streak</div>
                  <p className="text-3xl font-bold">{student?.streakDays || 0} <span className="text-lg text-slate-500">days</span></p>
                </motion.div>
                <motion.div variants={fadeUp} className="stat-card">
                  <div className="flex items-center gap-2 text-slate-400 text-sm"><BookOpen className="w-4 h-4 text-info" /> Sessions</div>
                  <p className="text-3xl font-bold">{overview?.totalSessions || 0}</p>
                </motion.div>
                <motion.div variants={fadeUp} className="stat-card">
                  <div className="flex items-center gap-2 text-slate-400 text-sm"><Target className="w-4 h-4 text-success" /> Avg Score</div>
                  <p className={`text-3xl font-bold ${getScoreColor(overview?.avgOverallScore || 0)}`}>{overview?.avgOverallScore || 0}%</p>
                </motion.div>
              </div>

              {/* Two columns */}
              <div className="grid lg:grid-cols-2 gap-6 mb-6">
                {/* Recent sessions */}
                <motion.div variants={fadeUp} className="glass p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold flex items-center gap-2"><Clock className="w-4 h-4 text-brand-400" /> Recent Sessions</h3>
                    <Link to="/history" className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1">View all <ChevronRight className="w-3 h-3" /></Link>
                  </div>
                  {recentSessions.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-8">No sessions yet. Start practicing!</p>
                  ) : (
                    <div className="space-y-3">
                      {recentSessions.map((s: any) => (
                        <div key={s.sessionId} className="flex items-center justify-between glass-sm px-4 py-3">
                          <div>
                            <p className="text-sm font-medium">{s.topicName}</p>
                            <p className="text-xs text-slate-500">{s.subjectName}</p>
                          </div>
                          <div className="text-right">
                            <p className={`text-sm font-bold ${getScoreColor(s.scorePct)}`}>{s.scorePct}%</p>
                            <p className="text-xs text-slate-500">+{s.xpEarned} XP</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>

                {/* Weak areas */}
                <motion.div variants={fadeUp} className="glass p-6">
                  <h3 className="font-semibold flex items-center gap-2 mb-4"><TrendingUp className="w-4 h-4 text-danger" /> Weak Areas</h3>
                  {weakAreas.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-8">No weak areas detected!</p>
                  ) : (
                    <div className="space-y-3">
                      {weakAreas.map((w: any, i: number) => (
                        <div key={i} className="glass-sm px-4 py-3">
                          <div className="flex items-center justify-between mb-2">
                            <div>
                              <p className="text-sm font-medium">{w.topicName}</p>
                              <p className="text-xs text-slate-500">{w.subjectName}</p>
                            </div>
                            <span className="text-sm font-bold text-danger">{w.avgScore}%</span>
                          </div>
                          <div className="h-1.5 bg-surface-3 rounded-full">
                            <div className="h-full bg-danger rounded-full transition-all" style={{ width: `${w.avgScore}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              </div>

              {/* Chart */}
              {subjectScores.length > 0 && (
                <motion.div variants={fadeUp} className="glass p-6 mb-6">
                  <h3 className="font-semibold mb-4">Subject Performance</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={subjectScores}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="subjectName" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} />
                      <Tooltip contentStyle={{ background: '#1a1f2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }} />
                      <Bar dataKey="avgScore" fill="#6366f1" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </motion.div>
              )}

              {/* Quick Practice CTA */}
              <motion.div variants={fadeUp} className="glass p-6 text-center">
                <h3 className="text-lg font-semibold mb-2">Ready to Practice?</h3>
                <p className="text-sm text-slate-400 mb-4">Start an adaptive practice session now</p>
                <Link to="/practice" className="btn-primary inline-flex items-center gap-2">
                  <Brain className="w-5 h-5" /> Start Practice
                </Link>
              </motion.div>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}
