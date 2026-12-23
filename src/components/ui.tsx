import { Loader2, Plus, Pencil, Trash2, Search } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useAuth } from '@/lib/auth';

function useCanEdit() {
  // Người dùng đã đăng nhập đều được sửa dữ liệu; quản lý tài khoản chỉ dành cho admin
  const { profile } = useAuth();
  return !!profile;
}

export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  const canEdit = useCanEdit();
  if (!canEdit) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 active:scale-95 transition shadow-sm"
    >
      <Plus size={16} />
      {label}
    </button>
  );
}

export function EditButton({ onClick }: { onClick: () => void }) {
  const canEdit = useCanEdit();
  if (!canEdit) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition"
      title="Sửa"
    >
      <Pencil size={16} />
    </button>
  );
}

export function DeleteButton({ onClick }: { onClick: () => void }) {
  const canEdit = useCanEdit();
  if (!canEdit) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition"
      title="Xóa"
    >
      <Trash2 size={16} />
    </button>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative">
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm w-full sm:w-64 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
      />
    </div>
  );
}

export function TableWrap({ children, loading }: { children: ReactNode; loading: boolean }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-slate-500">
        <Loader2 className="animate-spin mr-2" size={20} />
        Đang tải dữ liệu...
      </div>
    );
  }
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
      <table className="w-full text-sm text-left">{children}</table>
    </div>
  );
}

export function Th({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <th className={`px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide bg-slate-50 border-b border-slate-200 ${className}`}>
      {children}
    </th>
  );
}

export function Td({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <td className={`px-4 py-3 border-b border-slate-100 text-slate-700 ${className}`}>{children}</td>;
}

export function EmptyRow({ colSpan, label }: { colSpan: number; label: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-10 text-center text-slate-400">
        {label}
      </td>
    </tr>
  );
}
