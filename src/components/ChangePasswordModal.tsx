import { useMemo, useState } from 'react';
import { X, KeyRound, Loader2, Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface ChangePasswordModalProps {
  onClose: () => void;
}

interface Strength {
  score: number; // 0..4
  label: string;
  color: string;
  bar: string;
}

function assess(pw: string): { strength: Strength; checks: { label: string; ok: boolean }[] } {
  const checks = [
    { label: 'Ít nhất 8 ký tự', ok: pw.length >= 8 },
    { label: 'Có chữ hoa', ok: /[A-Z]/.test(pw) },
    { label: 'Có chữ thường', ok: /[a-z]/.test(pw) },
    { label: 'Có số', ok: /[0-9]/.test(pw) },
    { label: 'Có ký tự đặc biệt (!@#$...)', ok: /[^A-Za-z0-9]/.test(pw) },
    { label: 'Không quá đơn giản (không chứa abc, 123, mật khẩu...)', ok: pw.length > 0 && !/(abc|123|password|matkhau|qwerty|admin|thp@|\bkho\b)/i.test(pw) },
  ];
  const passed = checks.filter((c) => c.ok).length;
  const levels: Strength[] = [
    { score: 0, label: 'Rất yếu', color: 'text-red-600', bar: 'bg-red-500' },
    { score: 1, label: 'Yếu', color: 'text-red-600', bar: 'bg-red-500' },
    { score: 2, label: 'Trung bình', color: 'text-amber-600', bar: 'bg-amber-500' },
    { score: 3, label: 'Khá', color: 'text-lime-600', bar: 'bg-lime-500' },
    { score: 4, label: 'Mạnh', color: 'text-emerald-600', bar: 'bg-emerald-500' },
    { score: 5, label: 'Rất mạnh', color: 'text-emerald-600', bar: 'bg-emerald-500' },
  ];
  return { strength: levels[Math.min(passed, 5)], checks };
}

export default function ChangePasswordModal({ onClose }: ChangePasswordModalProps) {
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const { strength, checks } = useMemo(() => assess(newPw), [newPw]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (strength.score < 3) {
      setError('Mật khẩu mới chưa đủ mạnh. Hãy đảm bảo đủ 8 ký tự, có chữ hoa, chữ thường, số và không quá đơn giản.');
      return;
    }
    if (newPw !== confirmPw) {
      setError('Xác nhận mật khẩu không khớp.');
      return;
    }
    setSaving(true);
    // Xác thực lại bằng mật khẩu hiện tại trước khi đổi
    const { data: sessionData } = await supabase.auth.getSession();
    const email = sessionData.session?.user.email ?? '';
    const { error: verifyErr } = await supabase.auth.signInWithPassword({ email, password: currentPw });
    if (verifyErr) {
      setSaving(false);
      setError('Mật khẩu hiện tại không đúng.');
      return;
    }
    const { error: updErr } = await supabase.auth.updateUser({ password: newPw });
    setSaving(false);
    if (updErr) {
      const msg = updErr.message || '';
      if (msg.toLowerCase().includes('weak') || msg.toLowerCase().includes('leaked')) {
        setError('Mật khẩu này quá đơn giản hoặc đã bị lộ trên mạng. Vui lòng chọn mật khẩu khác.');
      } else {
        setError('Không đổi được mật khẩu. Vui lòng thử lại.');
      }
      console.error(updErr);
      return;
    }
    setDone(true);
  };

  const inputCls =
    'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition pr-10';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white rounded-t-2xl">
          <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <KeyRound size={18} className="text-blue-600" />
            Đổi mật khẩu
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition"
            aria-label="Đóng"
          >
            <X size={20} />
          </button>
        </div>

        {done ? (
          <div className="px-6 py-8 text-center space-y-4">
            <CheckCircle2 size={48} className="mx-auto text-emerald-500" />
            <p className="text-slate-700 font-medium">Đã đổi mật khẩu thành công.</p>
            <p className="text-sm text-slate-500">Lần sau đăng nhập hãy dùng mật khẩu mới.</p>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition"
            >
              Đóng
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="px-6 py-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Mật khẩu hiện tại *</label>
              <input
                type={showPw ? 'text' : 'password'}
                required
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                className={inputCls}
                autoComplete="current-password"
              />
            </div>

            <div className="relative">
              <label className="block text-sm font-medium text-slate-700 mb-1">Mật khẩu mới *</label>
              <input
                type={showPw ? 'text' : 'password'}
                required
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                className={inputCls}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="absolute right-2 top-[34px] p-1 text-slate-400 hover:text-slate-600 transition"
                aria-label={showPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            {newPw.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600">Độ mạnh</span>
                  <span className={`text-xs font-semibold ${strength.color}`}>{strength.label}</span>
                </div>
                <div className="flex gap-1">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className={`h-1.5 flex-1 rounded-full transition-colors ${
                        i < strength.score ? strength.bar : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
                <ul className="grid grid-cols-1 gap-1 pt-1">
                  {checks.map((c) => (
                    <li key={c.label} className={`flex items-center gap-1.5 text-xs ${c.ok ? 'text-emerald-600' : 'text-slate-400'}`}>
                      {c.ok ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
                      {c.label}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nhập lại mật khẩu mới *</label>
              <input
                type={showPw ? 'text' : 'password'}
                required
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                className={inputCls}
                autoComplete="new-password"
              />
              {confirmPw.length > 0 && newPw !== confirmPw && (
                <p className="text-xs text-red-600 mt-1">Xác nhận chưa khớp với mật khẩu mới.</p>
              )}
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition flex items-center gap-2"
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}
                {saving ? 'Đang đổi...' : 'Đổi mật khẩu'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
