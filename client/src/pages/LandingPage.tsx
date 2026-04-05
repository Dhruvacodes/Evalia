import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { BookOpen, BarChart3, Target, Trophy, Brain, TrendingUp } from 'lucide-react';

const features = [
  { icon: Brain, title: 'Adaptive Practice', desc: 'Questions auto-adjust to your skill level using smart algorithms' },
  { icon: BarChart3, title: 'Smart Analytics', desc: 'Moving averages, readiness scores, and performance trends' },
  { icon: Target, title: 'Weak Area Detection', desc: 'Automatically identifies topics that need more practice' },
  { icon: Trophy, title: 'Leaderboard', desc: 'Compete with peers across branches and subjects' },
  { icon: BookOpen, title: 'Question Bank', desc: '5-level difficulty system with detailed explanations' },
  { icon: TrendingUp, title: 'Progress Tracking', desc: 'Track streaks, XP, and improvement over time' },
];

const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.1 } } };
const fadeUp = { hidden: { opacity: 0, y: 30 }, visible: { opacity: 1, y: 0, transition: { duration: 0.6 } } };

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-surface-1 overflow-hidden">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 lg:px-16 py-5 border-b border-white/5">
        <div className="flex items-center gap-3">
          <img src="/EVALIA.png" alt="Evalia" className="h-9 w-auto object-contain" />
          <span className="text-xl font-bold text-white tracking-wide">Evalia</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="btn-secondary text-sm !py-2 !px-4">Sign In</Link>
          <Link to="/register" className="btn-primary text-sm !py-2 !px-4">Get Started</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative px-6 lg:px-16 pt-20 pb-28 text-center">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-1/4 w-96 h-96 bg-brand-500/10 rounded-full blur-[120px]" />
          <div className="absolute bottom-10 right-1/4 w-80 h-80 bg-info/10 rounded-full blur-[100px]" />
        </div>

        <motion.div initial="hidden" animate="visible" variants={stagger} className="relative z-10 max-w-4xl mx-auto">
          <motion.h1 variants={fadeUp} className="text-5xl lg:text-7xl font-extrabold leading-tight mb-6">
            Master Every Topic.{' '}
            <span className="gradient-text">Track Every Progress.</span>
          </motion.h1>
          <motion.p variants={fadeUp} className="text-lg text-slate-400 max-w-2xl mx-auto mb-10">
            Intelligent Adaptive Academic Practice & Performance Analytics — practice smarter, 
            track progress with moving averages, and conquer your weak areas.
          </motion.p>
          <motion.div variants={fadeUp} className="flex items-center justify-center gap-4 flex-wrap">
            <Link to="/register" className="btn-primary text-lg !px-8 !py-4">Start Learning →</Link>
            <Link to="/login" className="btn-secondary text-lg !px-8 !py-4">Admin Login</Link>
          </motion.div>

          {/* Floating stats */}
          <motion.div variants={fadeUp} className="flex items-center justify-center gap-8 mt-16 flex-wrap">
            {[
              { value: '10,000+', label: 'Questions' },
              { value: '50+', label: 'Subjects' },
              { value: 'Real-time', label: 'Analytics' },
            ].map((s) => (
              <div key={s.label} className="glass px-6 py-4 text-center">
                <div className="text-2xl font-bold text-brand-400">{s.value}</div>
                <div className="text-sm text-slate-400">{s.label}</div>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="px-6 lg:px-16 py-20 bg-surface-2/50">
        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}
          className="max-w-6xl mx-auto">
          <motion.h2 variants={fadeUp} className="text-3xl font-bold text-center mb-4">Everything You Need to Excel</motion.h2>
          <motion.p variants={fadeUp} className="text-slate-400 text-center mb-12 max-w-xl mx-auto">
            A complete academic practice ecosystem designed to adapt to your learning journey
          </motion.p>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => (
              <motion.div key={f.title} variants={fadeUp}
                className="glass p-6 group hover:border-brand-500/30 transition-all duration-300 cursor-default">
                <div className="w-12 h-12 rounded-xl bg-brand-500/10 flex items-center justify-center mb-4
                  group-hover:bg-brand-500/20 transition-colors">
                  <f.icon className="w-6 h-6 text-brand-400" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* How it works */}
      <section className="px-6 lg:px-16 py-20">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-12">How It Works</h2>
          <div className="grid md:grid-cols-3 gap-8 relative">
            <div className="hidden md:block absolute top-10 left-1/6 right-1/6 h-0.5 bg-gradient-to-r from-brand-500 via-info to-success" />
            {[
              { step: '1', title: 'Choose a Topic', desc: 'Select your subject and topic, configure difficulty' },
              { step: '2', title: 'Practice Adaptively', desc: 'Answer questions that match your skill level' },
              { step: '3', title: 'Track & Improve', desc: 'Review analytics, target weak areas, level up' },
            ].map((s) => (
              <div key={s.step} className="relative z-10 flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-brand-500 flex items-center justify-center text-white font-bold text-lg mb-4 shadow-lg shadow-brand-500/30">
                  {s.step}
                </div>
                <h3 className="text-lg font-semibold mb-2">{s.title}</h3>
                <p className="text-sm text-slate-400">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 px-6 lg:px-16 py-8 text-center">
        <div className="flex items-center justify-center gap-3 mb-4">
          <img src="/EVALIA.png" alt="Evalia" className="h-8 w-auto object-contain opacity-80" />
          <span className="font-bold text-white tracking-wide">Evalia</span>
        </div>
          <span className="text-sm">© 2025 Evalia — Intelligent Adaptive Academic Practice & Performance Analytics System</span>
      </footer>
    </div>
  );
}
