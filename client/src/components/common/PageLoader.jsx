import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function PageLoader() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-brand-600 flex items-center justify-center shadow-brand">
          <span className="text-white font-display font-bold text-xl">U</span>
        </div>
        <div className="flex gap-1.5">
          {[0,1,2].map(i => (
            <div key={i} className="w-2 h-2 rounded-full bg-brand-400 animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

export const Skeleton = ({ className = '' }) => (
  <div className={`skeleton ${className}`} />
);

export const SkeletonCard = () => (
  <div className="card p-5 space-y-3">
    <Skeleton className="h-4 w-1/3" />
    <Skeleton className="h-7 w-1/2" />
    <Skeleton className="h-3 w-full" />
    <Skeleton className="h-3 w-4/5" />
  </div>
);

export const StatCard = ({ label, value, icon, trend, color = 'blue', loading }) => {
  const styles = {
    blue:   'text-brand-600 bg-brand-50 border border-brand-200',
    green:  'text-emerald-600 bg-emerald-50 border border-emerald-200',
    amber:  'text-amber-600 bg-amber-50 border border-amber-200',
    purple: 'text-purple-600 bg-purple-50 border border-purple-200',
    red:    'text-red-600 bg-red-50 border border-red-200',
  };
  if (loading) return <SkeletonCard />;
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card-hover p-5">
      <div className="flex items-start justify-between mb-3">
        <span className="section-subtitle">{label}</span>
        {icon && <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg ${styles[color] || styles.blue}`}>{icon}</div>}
      </div>
      <div className="font-display font-bold text-3xl text-ink">{value ?? '—'}</div>
      {trend && (
        <div className={`text-xs mt-1.5 font-medium ${trend > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
          {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}% from last month
        </div>
      )}
    </motion.div>
  );
};

export const Modal = ({ open, onClose, title, children, size = 'md' }) => {
  const sizes = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  return (
    <AnimatePresence>
      {open && (
        <div className="modal-overlay">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0" onClick={onClose} />
          <motion.div initial={{ opacity: 0, scale: 0.96, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.18 }}
            className={`card relative z-10 w-full ${sizes[size]} max-h-[90vh] overflow-y-auto shadow-elevated`}>
            <div className="flex items-center justify-between p-5 border-b border-surface-border">
              <h3 className="font-display font-bold text-lg text-ink">{title}</h3>
              <button onClick={onClose} className="text-ink-muted hover:text-ink text-xl transition-colors leading-none w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface-muted">✕</button>
            </div>
            <div className="p-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export const EmptyState = ({ icon = '📭', title, subtitle, action }) => (
  <div className="flex flex-col items-center justify-center py-16 text-center">
    <span className="text-5xl mb-4">{icon}</span>
    <h3 className="font-display font-semibold text-ink text-lg mb-1">{title}</h3>
    {subtitle && <p className="text-ink-muted text-sm mb-6 max-w-xs">{subtitle}</p>}
    {action}
  </div>
);

export const Badge = ({ children, variant = 'blue' }) => {
  const v = { blue: 'badge-blue', green: 'badge-green', amber: 'badge-amber', red: 'badge-red', purple: 'badge-purple' };
  return <span className={v[variant] || v.blue}>{children}</span>;
};

export const SectionHeader = ({ title, subtitle, action }) => (
  <div className="flex items-start justify-between mb-6">
    <div>
      <h2 className="section-title">{title}</h2>
      {subtitle && <p className="section-subtitle mt-0.5">{subtitle}</p>}
    </div>
    {action && <div>{action}</div>}
  </div>
);

export const ConfirmDialog = ({ open, onClose, onConfirm, title, message, loading }) => (
  <Modal open={open} onClose={onClose} title={title} size="sm">
    <p className="text-ink-soft text-sm mb-6">{message}</p>
    <div className="flex gap-3">
      <button onClick={onClose} className="btn-ghost flex-1">Cancel</button>
      <button onClick={onConfirm} disabled={loading} className="btn-danger flex-1 justify-center py-2.5">
        {loading ? 'Deleting...' : 'Delete'}
      </button>
    </div>
  </Modal>
);
