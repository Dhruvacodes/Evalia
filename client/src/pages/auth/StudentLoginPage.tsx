import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Shield } from 'lucide-react';
import { authAPI } from '../../services/api';
import { useAuthStore } from '../../store/authStore';

const studentSchema = z.object({ email: z.string().email(), password: z.string().min(1, 'Password required') });
type StudentForm = z.infer<typeof studentSchema>;

export default function StudentLoginPage() {
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const login = useAuthStore((s) => s.login);

  const studentForm = useForm<StudentForm>({ resolver: zodResolver(studentSchema) });

  const onStudentLogin = async (data: StudentForm) => {
    setLoading(true);
    try {
      const res = await authAPI.studentLogin(data);
      login({ accessToken: res.data.accessToken, refreshToken: res.data.refreshToken }, res.data.student, 'STUDENT');
      toast.success(`Welcome back, ${res.data.student.fullName}!`);
      nav('/dashboard');
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Login failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-surface-1 flex">
      {/* Decorative Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-gradient-to-br from-brand-900 via-surface-2 to-surface-1 items-center justify-center p-12">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-brand-500/15 rounded-full blur-[100px]" />
          <div className="absolute bottom-1/4 right-1/4 w-60 h-60 bg-info/15 rounded-full blur-[80px]" />
        </div>
        <div className="relative z-10 text-center">
          <img src="/EVALIA.png" alt="Evalia" className="h-20 w-auto object-contain mx-auto mb-6 drop-shadow-[0_0_15px_rgba(255,255,255,0.1)]" />
          <h2 className="text-3xl font-bold mb-4">Welcome to Evalia</h2>
          <p className="text-slate-400 max-w-sm">Adaptive practice, real-time analytics, and intelligent performance tracking — all in one platform.</p>
        </div>
      </div>

      {/* Form Panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold">Student Login</h1>
            <Link to="/admin/login" className="flex items-center gap-2 text-sm text-slate-400 hover:text-brand-400 transition-colors">
              <Shield className="w-4 h-4" /> Admin Access
            </Link>
          </div>
          <p className="text-slate-400 mb-8">Enter your credentials to continue</p>

          <form onSubmit={studentForm.handleSubmit(onStudentLogin)} className="space-y-5">
            <div>
              <label className="text-sm text-slate-400 mb-1 block">Email</label>
              <input {...studentForm.register('email')} type="email" placeholder="you@college.edu" className="input-field" />
              {studentForm.formState.errors.email && <p className="text-danger text-xs mt-1">{studentForm.formState.errors.email.message}</p>}
            </div>
            <div>
              <label className="text-sm text-slate-400 mb-1 block">Password</label>
              <div className="relative">
                <input {...studentForm.register('password')} type={showPass ? 'text' : 'password'} placeholder="••••••••" className="input-field pr-12" />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">
                  {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {studentForm.formState.errors.password && <p className="text-danger text-xs mt-1">{studentForm.formState.errors.password.message}</p>}
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full !py-3.5 disabled:opacity-50">
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
            <p className="text-center text-sm text-slate-400 mt-4">
              Don't have an account? <Link to="/register" className="text-brand-400 hover:text-brand-300 font-medium">Register</Link>
            </p>
          </form>

          <div className="mt-8 text-center">
            <Link to="/" className="text-sm text-slate-500 hover:text-slate-300">← Back to home</Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
