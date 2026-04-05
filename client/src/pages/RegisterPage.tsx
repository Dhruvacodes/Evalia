import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { ChevronRight, ChevronLeft, Check, User, GraduationCap, Lock } from 'lucide-react';
import { authAPI, metaAPI } from '../services/api';
import { useAuthStore } from '../store/authStore';

const romanize = (num: number) => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][num - 1] || num.toString();

const schema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters'),
  rollNumber: z.string().min(1).regex(/^[A-Z0-9]+$/, 'Uppercase alphanumeric only'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  phone: z.string().optional(),
  branchId: z.number({ required_error: 'Select a branch' }).int().positive(),
  yearId: z.number({ required_error: 'Select academic year' }).int().positive(),
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'At least 8 characters'),
  confirmPassword: z.string(),
}).refine(d => d.password === d.confirmPassword, { message: "Passwords don't match", path: ['confirmPassword'] });

type FormData = z.infer<typeof schema>;

const steps = [
  { label: 'Personal', icon: User },
  { label: 'Academic', icon: GraduationCap },
  { label: 'Account', icon: Lock },
];

export default function RegisterPage() {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const login = useAuthStore((s) => s.login);

  const { register, handleSubmit, formState: { errors }, trigger, watch } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { gender: undefined, phone: '' },
  });

  const { data: branches } = useQuery({ queryKey: ['branches'], queryFn: () => metaAPI.getBranches().then((r: any) => r.data) });
  const { data: years } = useQuery({ queryKey: ['years'], queryFn: () => metaAPI.getYears().then((r: any) => r.data) });

  const password = watch('password', '');
  const strength = password.length >= 12 ? 4 : password.length >= 10 ? 3 : password.length >= 8 ? 2 : password.length >= 4 ? 1 : 0;
  const strengthLabels = ['', 'Weak', 'Fair', 'Strong', 'Very Strong'];
  const strengthColors = ['', 'bg-danger', 'bg-warning', 'bg-info', 'bg-success'];

  const nextStep = async () => {
    const fieldsPerStep: (keyof FormData)[][] = [
      ['fullName', 'rollNumber'],
      ['branchId', 'yearId'],
      ['email', 'password', 'confirmPassword'],
    ];
    const valid = await trigger(fieldsPerStep[step]);
    if (valid) setStep(s => Math.min(s + 1, 2));
  };

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const { confirmPassword: _, ...payload } = data;
      await authAPI.studentRegister(payload);
      // Auto-login
      const loginRes = await authAPI.studentLogin({ email: data.email, password: data.password });
      login({ accessToken: loginRes.data.accessToken, refreshToken: loginRes.data.refreshToken }, loginRes.data.student, 'STUDENT');
      toast.success('Welcome to Evalia! 🎉');
      nav('/dashboard');
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Registration failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-surface-1 flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg glass p-8">
        {/* Progress */}
        <div className="flex items-center justify-between mb-8">
          {steps.map((s, i) => (
            <div key={s.label} className="flex items-center gap-2">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all
                ${i < step ? 'bg-success text-white' : i === step ? 'bg-brand-500 text-white' : 'bg-surface-3 text-slate-500'}`}>
                {i < step ? <Check className="w-5 h-5" /> : <s.icon className="w-5 h-5" />}
              </div>
              <span className={`text-sm hidden sm:block ${i === step ? 'text-white font-medium' : 'text-slate-500'}`}>{s.label}</span>
              {i < 2 && <ChevronRight className="w-4 h-4 text-slate-600 mx-2" />}
            </div>
          ))}
        </div>

        <h2 className="text-2xl font-bold mb-1">Create Account</h2>
        <p className="text-slate-400 text-sm mb-6">Step {step + 1} of 3 — {steps[step].label} Info</p>

        <form onSubmit={handleSubmit(onSubmit)}>
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="space-y-4">
              {step === 0 && (<>
                <div>
                  <label className="text-sm text-slate-400 mb-1 block">Full Name *</label>
                  <input {...register('fullName')} className="input-field" placeholder="John Doe" />
                  {errors.fullName && <p className="text-danger text-xs mt-1">{errors.fullName.message}</p>}
                </div>
                <div>
                  <label className="text-sm text-slate-400 mb-1 block">Roll Number *</label>
                  <input {...register('rollNumber')} className="input-field" placeholder="CS2024001" />
                  {errors.rollNumber && <p className="text-danger text-xs mt-1">{errors.rollNumber.message}</p>}
                </div>
                <div>
                  <label className="text-sm text-slate-400 mb-1 block">Gender</label>
                  <select {...register('gender')} className="input-field">
                    <option value="">Select...</option>
                    <option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm text-slate-400 mb-1 block">Phone</label>
                  <input {...register('phone')} className="input-field" placeholder="+91 9876543210" />
                </div>
              </>)}

              {step === 1 && (<>
                <div>
                  <label className="text-sm text-slate-400 mb-1 block">Branch *</label>
                  <select {...register('branchId', { valueAsNumber: true })} className="input-field">
                    <option value="">Select branch...</option>
                    {branches?.map((b: any) => <option key={b.id} value={b.id}>{b.name} ({b.code})</option>)}
                  </select>
                  {errors.branchId && <p className="text-danger text-xs mt-1">{errors.branchId.message}</p>}
                </div>
                <div>
                  <label className="text-sm text-slate-400 mb-1 block">Academic Year *</label>
                  <select {...register('yearId', { valueAsNumber: true })} className="input-field">
                    <option value="">Select year...</option>
                    {years?.map((y: any) => <option key={y.id} value={y.id}>{y.label} — SEM {romanize(y.semester)}</option>)}
                  </select>
                  {errors.yearId && <p className="text-danger text-xs mt-1">{errors.yearId.message}</p>}
                </div>
              </>)}

              {step === 2 && (<>
                <div>
                  <label className="text-sm text-slate-400 mb-1 block">Email *</label>
                  <input {...register('email')} type="email" className="input-field" placeholder="you@college.edu" />
                  {errors.email && <p className="text-danger text-xs mt-1">{errors.email.message}</p>}
                </div>
                <div>
                  <label className="text-sm text-slate-400 mb-1 block">Password *</label>
                  <input {...register('password')} type="password" className="input-field" placeholder="Min 8 characters" />
                  {password && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-surface-3 rounded-full overflow-hidden flex gap-0.5">
                        {[1,2,3,4].map(i => <div key={i} className={`flex-1 rounded-full transition-all ${i <= strength ? strengthColors[strength] : ''}`} />)}
                      </div>
                      <span className={`text-xs ${strength >= 3 ? 'text-success' : strength >= 2 ? 'text-warning' : 'text-danger'}`}>
                        {strengthLabels[strength]}
                      </span>
                    </div>
                  )}
                  {errors.password && <p className="text-danger text-xs mt-1">{errors.password.message}</p>}
                </div>
                <div>
                  <label className="text-sm text-slate-400 mb-1 block">Confirm Password *</label>
                  <input {...register('confirmPassword')} type="password" className="input-field" placeholder="Repeat password" />
                  {errors.confirmPassword && <p className="text-danger text-xs mt-1">{errors.confirmPassword.message}</p>}
                </div>
              </>)}
            </motion.div>
          </AnimatePresence>

          {/* Navigation */}
          <div className="flex items-center justify-between mt-8">
            {step > 0 ? (
              <button type="button" onClick={() => setStep(s => s - 1)} className="btn-secondary !py-2.5 flex items-center gap-1">
                <ChevronLeft className="w-4 h-4" /> Back
              </button>
            ) : <Link to="/login" className="text-sm text-slate-400 hover:text-white">Already registered?</Link>}

            {step < 2 ? (
              <button type="button" onClick={nextStep} className="btn-primary !py-2.5 flex items-center gap-1">
                Next <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button type="submit" disabled={loading} className="btn-primary !py-2.5 disabled:opacity-50">
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            )}
          </div>
        </form>
      </motion.div>
    </div>
  );
}
