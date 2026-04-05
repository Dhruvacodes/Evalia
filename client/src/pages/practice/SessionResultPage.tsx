import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { Check, X, Brain, BookOpen, Home } from 'lucide-react';

export default function SessionResultPage() {
  const nav = useNavigate();
  const location = useLocation();
  const sessionResult = location.state?.sessionResult;

  useEffect(() => {
    if (!sessionResult) nav('/dashboard');
  }, [sessionResult, nav]);

  if (!sessionResult) return null;

  const session = sessionResult.session;
  const scorePct = session?.scorePct || 0;
  const grade = scorePct >= 90 ? 'S' : scorePct >= 80 ? 'A' : scorePct >= 70 ? 'B' : scorePct >= 60 ? 'C' : scorePct >= 50 ? 'D' : 'F';

  const getScoreColor = (score: number) => score >= 75 ? 'text-success' : score >= 50 ? 'text-warning' : 'text-danger';

  return (
    <div className="min-h-screen bg-surface-1 p-6">
      <div className="max-w-3xl mx-auto">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center mb-10">
          <div className="relative w-40 h-40 mx-auto mb-6">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              <circle cx="50" cy="50" r="42" fill="none" stroke="#232a3b" strokeWidth="8" />
              <motion.circle cx="50" cy="50" r="42" fill="none"
                stroke={scorePct >= 75 ? '#10b981' : scorePct >= 50 ? '#f59e0b' : '#f43f5e'}
                strokeWidth="8" strokeLinecap="round" strokeDasharray={`${scorePct * 2.64} 264`}
                initial={{ strokeDasharray: '0 264' }}
                animate={{ strokeDasharray: `${scorePct * 2.64} 264` }}
                transition={{ duration: 1.5, ease: 'easeOut' }} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-4xl font-bold ${getScoreColor(scorePct)}`}>{scorePct}%</span>
              <span className="text-sm text-slate-400">Grade {grade}</span>
            </div>
          </div>

          <h2 className="text-2xl font-bold mb-2">Session Complete!</h2>

          <div className="grid grid-cols-4 gap-3 mt-6">
            {[
              { label: 'Correct', value: session?.correctCount, color: 'text-success' },
              { label: 'Wrong', value: (session?.numQuestions || 0) - (session?.correctCount || 0), color: 'text-danger' },
              { label: 'Time', value: `${Math.round((session?.durationSeconds || 0) / 60)}m`, color: 'text-info' },
              { label: 'XP', value: `+${session?.xpEarned || 0}`, color: 'text-warning' },
            ].map(s => (
              <div key={s.label} className="glass-sm p-3 text-center">
                <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-xs text-slate-500">{s.label}</p>
              </div>
            ))}
          </div>
        </motion.div>

        <div className="space-y-3 mb-8">
          <h3 className="font-semibold mb-3">Question Review</h3>
          {(sessionResult.questions || []).map((q: any, i: number) => (
            <details key={i} className="glass-sm group">
              <summary className="px-4 py-3 cursor-pointer flex items-center justify-between">
                <span className="text-sm flex items-center gap-2">
                  {q.isCorrect ? <Check className="w-4 h-4 text-success" /> : <X className="w-4 h-4 text-danger" />}
                  Q{i + 1}: {(q.questionText || '').substring(0, 60)}...
                </span>
              </summary>
              <div className="px-4 pb-4 text-sm space-y-2 border-t border-white/5 pt-3">
                <p><strong>Your answer:</strong> <span className={q.isCorrect ? 'text-success' : 'text-danger'}>{q.selectedOption || 'Skipped'}</span></p>
                <p><strong>Correct:</strong> <span className="text-success">{q.correctOption}</span></p>
                {q.explanation && <p className="text-slate-400">{q.explanation}</p>}
              </div>
            </details>
          ))}
        </div>

        <div className="flex items-center justify-center gap-4">
          <button onClick={() => nav('/practice')} className="btn-secondary flex items-center gap-2">
            <Brain className="w-4 h-4" /> Practice Again
          </button>
          <button onClick={() => nav('/analytics')} className="btn-secondary flex items-center gap-2">
            <BookOpen className="w-4 h-4" /> Analytics
          </button>
          <button onClick={() => nav('/dashboard')} className="btn-primary flex items-center gap-2">
            <Home className="w-4 h-4" /> Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
