import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Check } from 'lucide-react';
import { studentAPI, metaAPI } from '../../services/api';
import { useSessionStore } from '../../store/sessionStore';

const romanize = (num: number) => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][num - 1] || num.toString();

export default function PracticeSetupPage() {
  const nav = useNavigate();
  const [branchId, setBranchId] = useState<number | null>(null);
  const [yearId, setYearId] = useState<number | null>(null);
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [topicId, setTopicId] = useState<number | null>(null);
  const [numQ, setNumQ] = useState(10);
  const [difficulty, setDifficulty] = useState('ADAPTIVE');
  const [loading, setLoading] = useState(false);

  const { data: branches } = useQuery({ queryKey: ['branches'], queryFn: () => metaAPI.getBranches().then(r => r.data) });
  const { data: years } = useQuery({ queryKey: ['years'], queryFn: () => metaAPI.getYears().then(r => r.data) });
  const { data: subjects, isLoading: loadingSubs } = useQuery({
    queryKey: ['subjects', branchId, yearId],
    queryFn: () => metaAPI.getSubjects(branchId!, yearId!).then(r => r.data),
    enabled: !!branchId && !!yearId,
  });
  const { data: topics, isLoading: loadingTops } = useQuery({
    queryKey: ['topics', subjectId],
    queryFn: () => metaAPI.getTopics(subjectId!).then(r => r.data),
    enabled: !!subjectId,
  });

  const startSession = async () => {
    if (!topicId) { toast.error('Select a topic'); return; }
    setLoading(true);
    try {
      const res = await studentAPI.startSession({ topicId, numQuestions: numQ, difficultyMode: difficulty });
      useSessionStore.getState().startSession(res.data.sessionId, res.data.questions);
      nav('/practice/active');
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Failed to start session');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-surface-1 p-6">
      <div className="max-w-2xl mx-auto">
        <button onClick={() => nav('/dashboard')} className="flex items-center gap-2 text-slate-400 hover:text-white text-sm mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>
        <h1 className="text-3xl font-bold mb-2">Practice Setup</h1>
        <p className="text-slate-400 mb-8">Configure your practice session</p>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="glass p-6">
             <label className="text-sm font-medium text-slate-300 mb-3 block">1. Academic Profile</label>
             <div className="grid grid-cols-2 gap-4">
               <select value={branchId || ''} onChange={e => { setBranchId(+e.target.value); setSubjectId(null); setTopicId(null); }} className="input-field">
                 <option value="">Select Branch...</option>
                 {(branches || []).map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
               </select>
               <select value={yearId || ''} onChange={e => { setYearId(+e.target.value); setSubjectId(null); setTopicId(null); }} className="input-field">
                 <option value="">Select Year...</option>
                 {(years || []).map((y: any) => <option key={y.id} value={y.id}>{y.label} (SEM {romanize(y.semester)})</option>)}
               </select>
             </div>
          </div>

          {branchId && yearId && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass p-6">
              <label className="text-sm font-medium text-slate-300 mb-3 block">2. Select Subject</label>
              {loadingSubs ? <div className="text-sm text-slate-400">Loading subjects...</div> : subjects?.length === 0 ? <div className="text-sm text-slate-400">No subjects found.</div> : (
              <div className="grid grid-cols-2 gap-3">
                {(subjects || []).map((s: any) => (
                  <button key={s.id} onClick={() => { setSubjectId(s.id); setTopicId(null); }}
                    className={`glass-sm p-4 text-left transition-all ${subjectId === s.id
                      ? 'border-brand-500 bg-brand-500/10' : 'hover:border-white/20'}`}>
                    <p className="font-medium text-sm">{s.name}</p>
                    <p className="text-xs text-slate-500">{s.code}</p>
                  </button>
                ))}
              </div>
              )}
            </motion.div>
          )}

          {subjectId && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass p-6">
              <label className="text-sm font-medium text-slate-300 mb-3 block">3. Select Topic</label>
              {loadingTops ? <div className="text-sm text-slate-400">Loading topics...</div> : topics?.length === 0 ? <div className="text-sm text-slate-400">No topics found.</div> : (
              <div className="space-y-2">
                {(topics || []).map((t: any) => (
                  <button key={t.id} onClick={() => setTopicId(t.id)}
                    className={`w-full glass-sm p-4 text-left flex items-center justify-between transition-all
                      ${topicId === t.id ? 'border-brand-500 bg-brand-500/10' : 'hover:border-white/20'}`}>
                    <div>
                      <p className="font-medium text-sm">{t.name}</p>
                    </div>
                    {topicId === t.id && <Check className="w-5 h-5 text-brand-400" />}
                  </button>
                ))}
              </div>
              )}
            </motion.div>
          )}

          {topicId && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass p-6 space-y-5">
              <div>
                <label className="text-sm font-medium text-slate-300 mb-2 block">Questions: {numQ}</label>
                <input type="range" min={5} max={30} step={5} value={numQ} onChange={e => setNumQ(+e.target.value)}
                  className="w-full accent-brand-500" />
                <div className="flex justify-between text-xs text-slate-500 mt-1"><span>5</span><span>30</span></div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-300 mb-2 block">Difficulty</label>
                <div className="grid grid-cols-5 gap-2">
                  {['ADAPTIVE', 'EASY', 'MEDIUM', 'HARD', 'MIXED'].map(d => (
                    <button key={d} onClick={() => setDifficulty(d)}
                      className={`py-2 rounded-lg text-xs font-medium transition-all
                        ${difficulty === d ? 'bg-brand-500 text-white' : 'bg-surface-3 text-slate-400 hover:text-white'}`}>
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <button onClick={startSession} disabled={loading} className="btn-primary w-full !py-4 text-lg disabled:opacity-50">
                {loading ? 'Starting...' : '🚀 Start Practice'}
              </button>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
