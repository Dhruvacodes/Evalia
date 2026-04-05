import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Check, X, Clock, Download } from 'lucide-react';
import { studentAPI } from '../services/api';

export default function HistoryPage() {
  const nav = useNavigate();
  const [page, setPage] = useState(1);
  const [limit] = useState(10);

  const { data, isLoading } = useQuery({
    queryKey: ['history', page, limit],
    queryFn: () => studentAPI.getHistory({ page, limit }).then(r => r.data),
  });

  const sessions = data?.data || [];
  const total = data?.total || 0;
  const totalPages = data?.totalPages || 1;

  const getScoreColor = (s: number) => s >= 75 ? 'text-success' : s >= 50 ? 'text-warning' : 'text-danger';

  const exportCSV = () => {
    const headers = 'Date,Topic,Subject,Questions,Correct,Score %,XP,Duration (s)\n';
    const rows = sessions.map((s: any) =>
      `${new Date(s.sessionDate).toLocaleDateString()},${s.topicName},${s.subjectName},${s.numQuestions},${s.correctCount},${s.scorePct},${s.xpEarned},${s.durationSeconds}`
    ).join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'evalia-history.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-surface-1 p-6">
      <div className="max-w-5xl mx-auto">
        <button onClick={() => nav('/dashboard')} className="flex items-center gap-2 text-slate-400 hover:text-white text-sm mb-4">
          <ArrowLeft className="w-4 h-4" /> Dashboard
        </button>
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold">Session History</h1>
          <button onClick={exportCSV} className="btn-secondary text-sm !py-2 flex items-center gap-2">
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>

        {isLoading ? (
          <div className="space-y-3">{[1,2,3,4,5].map(i => <div key={i} className="skeleton h-16 rounded-xl" />)}</div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-4xl mb-4">📋</p>
            <h3 className="text-xl font-bold mb-2">No Sessions Yet</h3>
            <p className="text-slate-400 mb-4">Start a practice session to see your history here.</p>
            <button onClick={() => nav('/practice')} className="btn-primary">Start Practice</button>
          </div>
        ) : (
          <>
            <div className="glass overflow-hidden mb-4">
              <table className="w-full text-sm">
                <thead className="bg-surface-3/50">
                  <tr>
                    {['Date', 'Subject', 'Topic', 'Questions', 'Score', 'XP', 'Duration'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs text-slate-400 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((s: any) => (
                    <motion.tr key={s.sessionId} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="border-t border-white/5 hover:bg-white/[0.02] transition-colors">
                      <td className="px-4 py-3 text-slate-400">{new Date(s.sessionDate).toLocaleDateString()}</td>
                      <td className="px-4 py-3 text-slate-400">{s.subjectName}</td>
                      <td className="px-4 py-3 font-medium">{s.topicName}</td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-1">
                          <Check className="w-3.5 h-3.5 text-success" />{s.correctCount}
                          <span className="text-slate-600">/</span>
                          {s.numQuestions}
                        </span>
                      </td>
                      <td className={`px-4 py-3 font-bold ${getScoreColor(s.scorePct)}`}>{s.scorePct}%</td>
                      <td className="px-4 py-3 text-warning">+{s.xpEarned}</td>
                      <td className="px-4 py-3 text-slate-400 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {Math.round(s.durationSeconds / 60)}m
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">{total} sessions total</p>
              <div className="flex items-center gap-2">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                  className="btn-secondary !py-1.5 !px-3 disabled:opacity-30">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm text-slate-400">Page {page} of {totalPages}</span>
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                  className="btn-secondary !py-1.5 !px-3 disabled:opacity-30">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
