import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Eye, EyeOff, GraduationCap } from 'lucide-react';
import { authAPI } from '../../services/api';
import { useAuthStore } from '../../store/authStore';

const adminSchema = z.object({ username: z.string().min(1, 'Username required'), password: z.string().min(1, 'Password required') });
type AdminForm = z.infer<typeof adminSchema>;

export default function AdminLoginPage() {
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const login = useAuthStore((s) => s.login);

  const adminForm = useForm<AdminForm>({ resolver: zodResolver(adminSchema) });

  const onAdminLogin = async (data: AdminForm) => {
    setLoading(true);
    try {
      const res = await authAPI.adminLogin(data);
      login({ accessToken: res.data.accessToken, refreshToken: res.data.refreshToken }, res.data.admin, res.data.admin.role);
      toast.success('Welcome to Admin Portal');
      nav('/admin');
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Login failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-surface-1 flex">
      {/* Decorative Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-gradient-to-br from-slate-900 via-surface-2 to-surface-1 items-center justify-center p-12 border-r border-white/5">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/3 left-1/3 w-96 h-96 bg-brand-500/10 rounded-full blur-[120px]" />
        </div>
        <div className="relative z-10 text-center">
          <img src="/EVALIA.png" alt="Evalia Admin" className="h-20 w-auto object-contain mx-auto mb-6 grayscale opacity-80" />
          <h2 className="text-3xl font-bold mb-4 text-white">System Administration</h2>
          <p className="text-slate-400 max-w-sm">Secure access for administrative personnel and content managers.</p>
        </div>
      </div>

      {/* Form Panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold">Admin Portal</h1>
            <Link to="/login" className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors">
              <GraduationCap className="w-4 h-4" /> Student Login
            </Link>
          </div>
          <p className="text-slate-400 mb-8">Authenticate with your system credentials</p>

          <form onSubmit={adminForm.handleSubmit(onAdminLogin)} className="space-y-5">
            <div>
              <label className="text-sm text-slate-400 mb-1 block">Username</label>
              <input {...adminForm.register('username')} placeholder="admin" className="input-field" />
              {adminForm.formState.errors.username && <p className="text-danger text-xs mt-1">{adminForm.formState.errors.username.message}</p>}
            </div>
            <div>
              <label className="text-sm text-slate-400 mb-1 block">Password</label>
              <div className="relative">
                <input {...adminForm.register('password')} type={showPass ? 'text' : 'password'} placeholder="••••••••" className="input-field pr-12" />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">
                  {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full !py-3.5 disabled:opacity-50">
              {loading ? 'Authenticating...' : 'Sign In as Admin'}
            </button>
          </form>

          <div className="mt-8 text-center">
            <Link to="/" className="text-sm text-slate-500 hover:text-slate-300">← Back to home</Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
