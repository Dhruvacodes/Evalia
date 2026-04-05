import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Trophy, Medal, Crown } from 'lucide-react';
import { adminAPI, metaAPI } from '../services/api';
import { useAuthStore } from '../store/authStore';

const romanize = (num: number) => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][num - 1] || num.toString();

export default function LeaderboardPage() {
  const nav = useNavigate();
  const student = useAuthStore(s => s.student);
  const [branchId, setBranchId] = useState<number>(student?.branchId || 0);
  const [yearId, setYearId] = useState<number>(student?.yearId || 0);

  const { data: branches } = useQuery({ queryKey: ['branches'], queryFn: () => metaAPI.getBranches().then((r: any) => r.data) });
  const { data: years } = useQuery({ queryKey: ['years'], queryFn: () => metaAPI.getYears().then((r: any) => r.data) });
  const { data: leaderboard, isLoading } = useQuery({
    queryKey: ['leaderboard', branchId, yearId],
    queryFn: () => adminAPI.getLeaderboard({ branchId, yearId }).then((r: any) => r.data),
    enabled: !!branchId && !!yearId,
  });

  const myRank = leaderboard?.find((r: any) => r.studentId === student?.studentId);
  const top3 = (leaderboard || []).slice(0, 3);
  const rest = (leaderboard || []).slice(3);

  const podiumColors = ['from-yellow-500/20 to-yellow-600/5 border-yellow-500/30', 'from-slate-400/20 to-slate-500/5 border-slate-400/30', 'from-amber-700/20 to-amber-800/5 border-amber-700/30'];
  const podiumIcons = [Crown, Medal, Medal];
  const podiumHeights = ['h-36', 'h-28', 'h-24'];
  const podiumOrder = [1, 0, 2]; // Silver, Gold, Bronze

  return (
    <div className="min-h-screen bg-surface-1 p-6">
      <div className="max-w-5xl mx-auto">
        <button onClick={() => nav('/dashboard')} className="flex items-center gap-2 text-slate-400 hover:text-white text-sm mb-4">
          <ArrowLeft className="w-4 h-4" /> Dashboard
        </button>
        <h1 className="text-3xl font-bold mb-6 flex items-center gap-3"><Trophy className="w-8 h-8 text-warning" /> Leaderboard</h1>

        {/* Filters */}
        <div className="flex gap-3 mb-8 flex-wrap">
          <select value={branchId} onChange={e => setBranchId(+e.target.value)} className="input-field !w-auto">
            <option value={0}>Select Branch</option>
            {(branches || []).map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select value={yearId} onChange={e => setYearId(+e.target.value)} className="input-field !w-auto">
            <option value={0}>Select Year</option>
            {(years || []).map((y: any) => <option key={y.id} value={y.id}>{y.label} (SEM {romanize(y.semester)})</option>)}
          </select>
        </div>

        {/* My rank banner */}
        {myRank && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="glass p-4 mb-8 flex items-center justify-between border-brand-500/30 bg-brand-500/5">
            <span className="text-sm">You are ranked <strong className="text-brand-400">#{myRank.xpRank}</strong> in your branch</span>
            <span className="text-sm text-slate-400">{myRank.totalXp} XP · {myRank.avgScore}% avg</span>
          </motion.div>
        )}

        {isLoading ? (
          <div className="space-y-3">{[1,2,3,4,5].map(i => <div key={i} className="skeleton h-16 rounded-xl" />)}</div>
        ) : !branchId || !yearId ? (
          <p className="text-slate-500 text-center py-12">Select branch and year to view leaderboard</p>
        ) : leaderboard?.length === 0 ? (
          <p className="text-slate-500 text-center py-12">No leaderboard data yet</p>
        ) : (
          <>
            {/* Podium */}
            {top3.length >= 3 && (
              <div className="flex items-end justify-center gap-4 mb-10">
                {podiumOrder.map(idx => {
                  const p = top3[idx];
                  const Icon = podiumIcons[idx];
                  return (
                    <motion.div key={idx} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.2 }}
                      className={`flex flex-col items-center bg-gradient-to-b ${podiumColors[idx]} border rounded-2xl p-4 w-36 ${podiumHeights[idx]} justify-end`}>
                      <Icon className={`w-6 h-6 mb-2 ${idx === 0 ? 'text-yellow-400' : idx === 1 ? 'text-slate-400' : 'text-amber-600'}`} />
                      <p className="text-sm font-bold text-center truncate w-full">{p.fullName}</p>
                      <p className="text-xs text-slate-400">{p.totalXp} XP</p>
                      <p className="text-xs text-slate-500">{p.avgScore}%</p>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {/* Table */}
            <div className="glass overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-surface-3/50">
                  <tr>
                    {['Rank', 'Student', 'Roll No', 'Avg Score', 'XP', 'Sessions'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs text-slate-400 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rest.map((r: any) => {
                    const isMe = r.studentId === student?.studentId;
                    return (
                      <tr key={r.studentId} className={`border-t border-white/5 ${isMe ? 'bg-brand-500/5' : 'hover:bg-white/[0.02]'}`}>
                        <td className="px-4 py-3 font-bold">#{r.xpRank}</td>
                        <td className="px-4 py-3 font-medium">{r.fullName} {isMe && <span className="text-xs text-brand-400">(You)</span>}</td>
                        <td className="px-4 py-3 text-slate-400">{r.rollNumber}</td>
                        <td className="px-4 py-3">{r.avgScore}%</td>
                        <td className="px-4 py-3 text-warning font-medium">{r.totalXp}</td>
                        <td className="px-4 py-3">{r.totalSessions}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
