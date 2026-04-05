import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ChevronRight, Check, X, SkipForward, Star } from 'lucide-react';
import { studentAPI } from '../../services/api';
import { useSessionStore } from '../../store/sessionStore';

export default function ActivePracticePage() {
  const nav = useNavigate();
  const { sessionId, questions, completeSession: stopStoreSession } = useSessionStore();
  
  const [qIdx, setQIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);
  const [feedback, setFeedback] = useState<any>(null);
  const [results, setResults] = useState<any[]>([]);
  const [startTime] = useState(Date.now());
  const [qStartTime, setQStartTime] = useState(Date.now());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!sessionId || questions.length === 0) {
      nav('/practice');
    }
  }, [sessionId, questions, nav]);

  if (!sessionId || questions.length === 0) return null;

  const submitAnswer = async () => {
    setLoading(true);
    try {
      const timeTaken = Math.round((Date.now() - qStartTime) / 1000);
      const res = await studentAPI.submitAnswer(sessionId, {
        questionId: questions[qIdx].questionId,
        selectedOption: selected,
        timeTakenSec: timeTaken,
      });
      setFeedback(res.data);
      setAnswered(true);
      setResults(prev => [...prev, { ...res.data, selected, timeTaken }]);
    } catch (err: any) {
      toast.error('Failed to submit answer');
    } finally { setLoading(false); }
  };

  const nextQuestion = () => {
    if (qIdx < questions.length - 1) {
      setQIdx(qIdx + 1);
      setSelected(null);
      setAnswered(false);
      setFeedback(null);
      setQStartTime(Date.now());
    } else {
      completeSession();
    }
  };

  const completeSession = async () => {
    setLoading(true);
    try {
      const duration = Math.round((Date.now() - startTime) / 1000);
      const res = await studentAPI.completeSession(sessionId, duration);
      stopStoreSession();
      nav('/practice/result', { state: { sessionResult: res.data } });
    } catch (err: any) {
      toast.error('Failed to complete session');
    } finally { setLoading(false); }
  };

  const q = questions[qIdx];
  const progress = ((qIdx + (answered ? 1 : 0)) / questions.length) * 100;
  const correctSoFar = results.filter(r => r.isCorrect).length;

  return (
    <div className="min-h-screen bg-surface-1 flex flex-col">
      <div className="bg-surface-2 border-b border-white/5 px-6 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <span className="text-sm font-medium">Q {qIdx + 1} of {questions.length}</span>
          <div className="flex-1 mx-6 h-2 bg-surface-3 rounded-full">
            <motion.div className="h-full bg-brand-500 rounded-full" animate={{ width: `${progress}%` }} />
          </div>
          <span className="text-sm text-success font-medium">{correctSoFar}/{qIdx + (answered ? 1 : 0)}</span>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-3xl w-full">
          <AnimatePresence mode="wait">
            <motion.div key={qIdx} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
              <div className="flex items-center gap-2 mb-4">
                {[...Array(q.difficultyLevel)].map((_, i) => <Star key={i} className="w-4 h-4 text-warning fill-warning" />)}
                {[...Array(5 - q.difficultyLevel)].map((_, i) => <Star key={i} className="w-4 h-4 text-surface-4" />)}
              </div>

              <h2 className="text-xl font-semibold mb-8 leading-relaxed">{q.questionText}</h2>

              <div className="grid gap-3">
                {['A', 'B', 'C', 'D'].map(opt => {
                  const text = q[`option${opt}`];
                  let cls = 'glass-sm p-4 text-left transition-all cursor-pointer ';

                  if (answered) {
                    if (opt === feedback?.correctOption) cls += 'border-success bg-success/10 ';
                    else if (opt === selected && !feedback?.isCorrect) cls += 'border-danger bg-danger/10 ';
                    else cls += 'opacity-50 ';
                  } else {
                    cls += selected === opt ? 'border-brand-500 bg-brand-500/10 ' : 'hover:border-white/20 ';
                  }

                  return (
                    <button key={opt} onClick={() => !answered && setSelected(opt)} disabled={answered} className={cls}>
                      <div className="flex items-center gap-3">
                        <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold
                          ${selected === opt && !answered ? 'bg-brand-500 text-white' :
                            answered && opt === feedback?.correctOption ? 'bg-success text-white' :
                            answered && opt === selected ? 'bg-danger text-white' : 'bg-surface-3 text-slate-400'}`}>
                          {opt}
                        </span>
                        <span className="text-sm">{text}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {answered && feedback?.explanation && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className="mt-6 glass-sm p-4 border-l-4 border-info">
                  <p className="text-sm text-slate-300">{feedback.explanation}</p>
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="bg-surface-2 border-t border-white/5 px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          {!answered ? (
            <>
              <button onClick={() => { setSelected(null); submitAnswer(); }}
                className="btn-secondary !py-2.5 flex items-center gap-1 text-sm">
                <SkipForward className="w-4 h-4" /> Skip
              </button>
              <button onClick={submitAnswer} disabled={!selected || loading}
                className="btn-primary !py-2.5 disabled:opacity-50">
                {loading ? 'Submitting...' : 'Submit Answer'}
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2">
                {feedback?.isCorrect
                  ? <span className="flex items-center gap-1 text-success font-medium"><Check className="w-5 h-5" /> Correct!</span>
                  : <span className="flex items-center gap-1 text-danger font-medium"><X className="w-5 h-5" /> Wrong</span>}
              </div>
              <button onClick={nextQuestion} className="btn-primary !py-2.5 flex items-center gap-1">
                {qIdx < questions.length - 1 ? <>Next <ChevronRight className="w-4 h-4" /></> : 'Finish Session'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
