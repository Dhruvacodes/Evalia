import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, BookOpen, X, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { adminAPI } from '../../services/api';

export default function QuestionsManager() {
  const [viewQId, setViewQId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const limit = 10;

  const { data: questionsResponse, isLoading } = useQuery({ 
    queryKey: ['adminQs', page, search], 
    queryFn: () => adminAPI.getQuestions({ page, limit, search }).then((r: any) => r.data) 
  });

  const { data: qDetail } = useQuery({ 
    queryKey: ['qDetail', viewQId], 
    queryFn: () => adminAPI.getQuestionById(viewQId!).then((r: any) => r.data.data),
    enabled: !!viewQId 
  });

  return (
    <>
      <div className="glass overflow-hidden flex flex-col">
        <div className="p-4 border-b border-white/5 flex items-center justify-between">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input 
              type="text" 
              placeholder="Search questions..." 
              value={search} 
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              className="input-field pl-9 !py-2 !w-64"
            />
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-3/50">
              <tr>
                <th className="px-4 py-3 text-left">Subject</th>
                <th className="px-4 py-3 text-left">Topic</th>
                <th className="px-4 py-3 text-left">Level</th>
                <th className="px-4 py-3 text-left">Preview</th>
                <th className="px-4 py-3 text-left">Success</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={6} className="text-center py-6 text-slate-500">Loading...</td></tr>
              ) : (questionsResponse?.data || []).length === 0 ? (
                <tr><td colSpan={6} className="text-center py-6 text-slate-500">No questions found. Try importing or seeding.</td></tr>
              ) : (
                (questionsResponse?.data || []).map((q: any) => (
                  <tr key={q.questionId} className="border-t border-white/5 hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-medium">{q.subjectName}</td>
                    <td className="px-4 py-3 text-slate-400">{q.topicName}</td>
                    <td className="px-4 py-3">Lvl {q.difficultyLevel}</td>
                    <td className="px-4 py-3 text-slate-400">{q.questionPreview}</td>
                    <td className="px-4 py-3"><span className={`font-medium ${q.successRate > 60 ? 'text-success' : 'text-danger'}`}>{q.successRate}%</span></td>
                    <td className="px-4 py-3">
                      <button onClick={() => setViewQId(q.questionId)} className="flex items-center gap-1 text-xs px-3 py-1 bg-brand-500/10 text-brand-400 rounded hover:bg-brand-500/20 transition-colors">
                        <Eye className="w-3 h-3" /> View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {questionsResponse?.pagination && (
          <div className="p-4 border-t border-white/5 flex items-center justify-between">
            <span className="text-sm text-slate-400">Total: {questionsResponse.pagination.totalRecords}</span>
            <div className="flex items-center gap-2">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="p-1 glass-sm hover:bg-white/10 disabled:opacity-50 transition-colors rounded"><ChevronLeft className="w-5 h-5"/></button>
              <span className="text-sm font-medium">Page {questionsResponse.pagination.currentPage} of {questionsResponse.pagination.totalPages || 1}</span>
              <button disabled={page >= (questionsResponse.pagination.totalPages || 1)} onClick={() => setPage(p => p + 1)} className="p-1 glass-sm hover:bg-white/10 disabled:opacity-50 transition-colors rounded"><ChevronRight className="w-5 h-5"/></button>
            </div>
          </div>
        )}
      </div>

      {viewQId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-2 border border-white/10 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-4 border-b border-white/5 flex items-center justify-between sticky top-0 bg-surface-2/90 backdrop-blur">
              <h2 className="font-semibold flex items-center gap-2"><BookOpen className="w-4 h-4 text-brand-400" /> Question #{viewQId}</h2>
              <button onClick={() => setViewQId(null)} className="p-1 hover:bg-white/10 rounded text-slate-400">
                <X className="w-5 h-5"/>
              </button>
            </div>
            <div className="p-6">
              {!qDetail ? <p className="text-sm text-slate-400">Loading details...</p> : (
                <div className="space-y-6">
                  <div className="flex gap-4">
                    <span className="text-xs bg-brand-500/20 text-brand-400 px-2 py-1 rounded">{qDetail.subjectName}</span>
                    <span className="text-xs bg-info/20 text-info px-2 py-1 rounded">{qDetail.topicName}</span>
                    <span className="text-xs bg-warning/20 text-warning font-medium px-2 py-1 rounded">Difficulty Lvl {qDetail.difficultyLevel}</span>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-3 text-lg leading-relaxed">{qDetail.questionText}</h3>
                    <div className="grid gap-2 text-sm text-slate-300">
                      <div className={`p-3 rounded border ${qDetail.correctOption === 'A' ? 'border-success bg-success/10 text-success' : 'border-white/5 bg-surface-3'}`}><strong>A.</strong> {qDetail.optionA}</div>
                      <div className={`p-3 rounded border ${qDetail.correctOption === 'B' ? 'border-success bg-success/10 text-success' : 'border-white/5 bg-surface-3'}`}><strong>B.</strong> {qDetail.optionB}</div>
                      <div className={`p-3 rounded border ${qDetail.correctOption === 'C' ? 'border-success bg-success/10 text-success' : 'border-white/5 bg-surface-3'}`}><strong>C.</strong> {qDetail.optionC}</div>
                      <div className={`p-3 rounded border ${qDetail.correctOption === 'D' ? 'border-success bg-success/10 text-success' : 'border-white/5 bg-surface-3'}`}><strong>D.</strong> {qDetail.optionD}</div>
                    </div>
                  </div>
                  {qDetail.explanation && (
                    <div className="p-4 bg-info/10 border-l-4 border-info rounded">
                      <p className="text-xs text-info font-semibold mb-1 uppercase tracking-wider">Explanation</p>
                      <p className="text-sm text-slate-300">{qDetail.explanation}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
