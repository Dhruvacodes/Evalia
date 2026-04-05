import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Shield, Users, BookOpen, Brain, Activity, LogOut, Download } from 'lucide-react';
import { adminAPI } from '../services/api';
import { useAuthStore } from '../store/authStore';
import QuestionsManager from './admin/QuestionsManager';

const tabs = ['Overview', 'Users', 'Questions', 'Categories', 'Import'];
const romanize = (num: number) => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][num - 1] || num.toString();

export default function AdminPanel() {
  const [tab, setTab] = useState(0);
  const nav = useNavigate();
  const logout = useAuthStore(s => s.logout);
  const admin = useAuthStore(s => s.admin);

  // Queries
  const { data: overview } = useQuery({ queryKey: ['adminOverview'], queryFn: () => adminAPI.getAdminDashboard().then((r: any) => r.data) });
  const { data: students, refetch: refetchStudents } = useQuery({ queryKey: ['adminStudents'], queryFn: () => adminAPI.getStudents().then((r: any) => r.data) });
  const { data: subjects } = useQuery({ queryKey: ['adminSubjects'], queryFn: () => adminAPI.getSubjects().then((r: any) => r.data) });
  
  // State for content creation
  const [newSubj, setNewSubj] = useState({ name: '', code: '' });
  const [newTopic, setNewTopic] = useState({ subjectId: 0, name: '' });
  const [jsonInput, setJsonInput] = useState('');

  const handleStatusToggle = async (id: number, currentStatus: boolean) => {
    try {
      await adminAPI.updateStudentStatus(id, !currentStatus);
      refetchStudents();
      toast.success(currentStatus ? 'User deactivated' : 'User activated');
    } catch {
      toast.error('Failed to update status');
    }
  };

  const createSubject = async () => {
    try {
      await adminAPI.createSubject({ subjectName: newSubj.name, subjectCode: newSubj.code });
      toast.success('Subject created');
      setNewSubj({ name: '', code: '' });
    } catch { toast.error('Failed to create subject'); }
  };

  const createTopic = async () => {
    try {
      await adminAPI.createTopic({ subjectId: newTopic.subjectId, topicName: newTopic.name });
      toast.success('Topic created');
      setNewTopic({ subjectId: 0, name: '' });
    } catch { toast.error('Failed to create topic'); }
  };

  const importQuestions = async () => {
    try {
      const parsed = JSON.parse(jsonInput);
      if (!Array.isArray(parsed)) throw new Error('Root must remain an array');
      const res = await adminAPI.bulkImport(parsed);
      toast.success(`Imported ${res.data.count} questions`);
      setJsonInput('');
    } catch (e: any) {
      toast.error(e.message || 'Invalid JSON format');
    }
  };

  return (
    <div className="min-h-screen bg-surface-1 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-surface-2 border-r border-white/5 flex flex-col">
        <div className="p-6 border-b border-white/5">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="w-6 h-6 text-brand-500" />
            <span className="text-xl font-bold">Admin Portal</span>
          </div>
          <p className="text-sm text-slate-400">Welcome, {admin?.fullName}</p>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          {[
            { label: 'Overview', icon: Activity },
            { label: 'Users', icon: Users },
            { label: 'Questions', icon: BookOpen },
            { label: 'Categories', icon: Brain },
            { label: 'Bulk Import', icon: Download },
          ].map((t, i) => (
            <button key={t.label} onClick={() => setTab(i)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-all
                ${i === tab ? 'bg-brand-500/10 text-brand-400 font-medium' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
              <t.icon className="w-5 h-5" /> {t.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-white/5">
          <button onClick={() => { logout(); nav('/login'); }}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-slate-400 hover:text-danger w-full hover:bg-danger/10 transition-all">
            <LogOut className="w-5 h-5" /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-y-auto">
        <h1 className="text-2xl font-bold mb-8">{tabs[tab]}</h1>

        {/* Overview Tab */}
        {tab === 0 && overview && (
          <div className="grid grid-cols-3 gap-6">
            <div className="stat-card">
              <Users className="w-6 h-6 text-brand-400 mb-2" />
              <p className="text-3xl font-bold">{overview.totalStudents}</p>
              <p className="text-sm text-slate-400">Total Students</p>
            </div>
            <div className="stat-card">
              <Brain className="w-6 h-6 text-success mb-2" />
              <p className="text-3xl font-bold">{overview.totalSessions}</p>
              <p className="text-sm text-slate-400">Total Sessions</p>
            </div>
            <div className="stat-card">
              <BookOpen className="w-6 h-6 text-info mb-2" />
              <p className="text-3xl font-bold">{overview.totalQuestions}</p>
              <p className="text-sm text-slate-400">Active Questions</p>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {tab === 1 && (
          <div className="glass overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-surface-3/50">
                <tr>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Roll No</th>
                  <th className="px-4 py-3 text-left">Branch</th>
                  <th className="px-4 py-3 text-left">XP</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {(students?.data || []).map((s: any) => (
                  <tr key={s.studentId} className="border-t border-white/5 hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-medium">{s.fullName}</td>
                    <td className="px-4 py-3 text-slate-400">{s.rollNumber}</td>
                    <td className="px-4 py-3 text-slate-400">{s.branchName}</td>
                    <td className="px-4 py-3 text-warning">{s.totalXp}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs ${s.isActive ? 'bg-success/20 text-success' : 'bg-danger/20 text-danger'}`}>
                        {s.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => handleStatusToggle(s.studentId, s.isActive)}
                        className={`text-xs px-3 py-1 rounded ${s.isActive ? 'bg-danger/20 text-danger hover:bg-danger/30' : 'bg-success/20 text-success hover:bg-success/30'}`}>
                        {s.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Questions Tab */}
        {tab === 2 && <QuestionsManager />}

        {/* Categories Tab */}
        {tab === 3 && (
          <div className="grid md:grid-cols-2 gap-8">
            <div className="glass p-6">
              <h3 className="font-semibold mb-4">Create Subject</h3>
              <div className="space-y-4">
                <input placeholder="Subject Name" value={newSubj.name} onChange={e => setNewSubj(s => ({ ...s, name: e.target.value }))} className="input-field" />
                <input placeholder="Subject Code" value={newSubj.code} onChange={e => setNewSubj(s => ({ ...s, code: e.target.value }))} className="input-field" />
                <button onClick={createSubject} className="btn-primary w-full">Save Subject</button>
              </div>
            </div>
            <div className="glass p-6">
              <h3 className="font-semibold mb-4">Create Topic</h3>
              <div className="space-y-4">
                <select value={newTopic.subjectId} onChange={e => setNewTopic(s => ({ ...s, subjectId: +e.target.value }))} className="input-field">
                  <option value={0}>Select Subject</option>
                  {(subjects || []).map((s: any) => <option key={s.subjectId} value={s.subjectId}>{s.subjectName}</option>)}
                </select>
                <input placeholder="Topic Name" value={newTopic.name} onChange={e => setNewTopic(s => ({ ...s, name: e.target.value }))} className="input-field" />
                <button onClick={createTopic} className="btn-primary w-full">Save Topic</button>
              </div>
            </div>
          </div>
        )}

        {/* Import Tab */}
        {tab === 4 && (
          <div className="glass p-6">
            <h3 className="font-semibold mb-2">Bulk Import Questions (JSON)</h3>
            <p className="text-sm text-slate-400 mb-6">Paste JSON array of questions. Required fields: topicId, questionText, optionA/B/C/D, correctOption, difficultyLevel (1-5).</p>
            <textarea
              className="input-field font-mono text-xs w-full h-96 mb-4"
              value={jsonInput}
              onChange={e => setJsonInput(e.target.value)}
              placeholder="[{ ... }]"
            />
            <div className="flex items-center gap-4">
              <button onClick={importQuestions} className="btn-primary inline-flex items-center gap-2">
                <Download className="w-5 h-5" /> Run Import
              </button>
              <button onClick={async () => {
                try {
                  const res = await adminAPI.runSeed();
                  toast.success(res.data.message || 'Seed executed successfully');
                } catch { toast.error('Failed to run seed'); }
              }} className="btn-secondary inline-flex items-center gap-2 border-brand-500 text-brand-400">
                <Brain className="w-5 h-5" /> Load Pre-built Mock Data (Seed)
              </button>
            </div>
          </div>
        )}
      </main>


    </div>
  );
}
