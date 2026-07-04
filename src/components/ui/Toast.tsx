import React from 'react';
import { useToastStore, ToastItem } from '../../store/useToastStore';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
      ))}
    </div>
  );
};

interface ToastCardProps {
  toast: ToastItem;
  onClose: () => void;
}

const ToastCard: React.FC<ToastCardProps> = ({ toast, onClose }) => {
  let icon = <Info className="w-5 h-5 text-[#6366F1]" />;
  let bgClass = 'bg-[#141720] border-[#6366F1]/30';
  
  if (toast.type === 'success') {
    icon = <CheckCircle className="w-5 h-5 text-[#10B981]" />;
    bgClass = 'bg-[#141720] border-[#10B981]/30';
  } else if (toast.type === 'error') {
    icon = <AlertCircle className="w-5 h-5 text-[#EF4444]" />;
    bgClass = 'bg-[#141720] border-[#EF4444]/30';
  }

  return (
    <div
      className={`flex items-start gap-3 p-4 rounded-xl border shadow-xl text-sm ${bgClass} text-[#F1F5F9] pointer-events-auto animate-in slide-in-from-right-5 fade-in duration-300`}
    >
      <div className="flex-shrink-0 mt-0.5">{icon}</div>
      <div className="flex-1 text-xs font-medium text-[#F1F5F9] pr-4">{toast.message}</div>
      <button
        onClick={onClose}
        className="flex-shrink-0 text-[#94A3B8] hover:text-[#F1F5F9] transition-colors p-0.5 rounded"
        aria-label="Dismiss toast"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
