import { useState } from 'react';
import { Warehouse, Loader2, LogIn, Building2, User } from 'lucide-react';
import { useAuth } from '@/lib/auth';

export default function LoginPage() {
  const { signIn } = useAuth();
  const [authMode, setAuthMode] = useState<'local' | 'domain'>('local');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email || !password) {
      setError('Vui lòng nhập email và mật khẩu');
      return;
    }
    setLoading(true);
    const { error: err } = await signIn(email, password);
    if (err) setError(err);
    setLoading(false);
  };

  const inputCls =
    'w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition';

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-8">
          <div className="flex flex-col items-center mb-6">
            <div className="w-14 h-14 rounded-xl bg-blue-600 flex items-center justify-center text-white mb-3">
              <Warehouse size={28} />
            </div>
            <h1 className="text-xl font-bold text-slate-900">AMS – KHO HÀNH CHÍNH</h1>
            <p className="text-sm text-slate-500 mt-1">Đăng nhập để sử dụng phần mềm</p>
          </div>

          <div className="grid grid-cols-2 gap-2 mb-6">
            <button
              type="button"
              onClick={() => setAuthMode('local')}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border-2 transition ${
                authMode === 'local'
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 text-slate-500 hover:border-slate-300'
              }`}
            >
              <User size={16} />
              Tài khoản nội bộ
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('domain')}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border-2 transition ${
                authMode === 'domain'
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 text-slate-500 hover:border-slate-300'
              }`}
            >
              <Building2 size={16} />
              Tài khoản domain
            </button>
          </div>

          {authMode === 'domain' ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-5 text-sm text-amber-800 text-center">
              <Building2 size={20} className="mx-auto mb-2 text-amber-600" />
              Đăng nhập qua domain của công ty (email doanh nghiệp, xác thực tập trung) sẽ được khai báo và kích hoạt sau.
              Hiện tại vui lòng dùng <b>tài khoản nội bộ</b>.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  className={inputCls}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ten@congty.vn"
                  autoComplete="email"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Mật khẩu</label>
                <input
                  type="password"
                  className={inputCls}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
              </div>
              {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition"
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
                {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
              </button>
            </form>
          )}

          <p className="text-xs text-slate-400 text-center mt-6">
            Tài khoản do quản trị viên cấp. Người chưa có tài khoản không thể tự đăng ký.
          </p>
        </div>
      </div>
    </div>
  );
}
