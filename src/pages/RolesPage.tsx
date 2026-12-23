import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import type { Profile, UserRole } from '@/lib/types';
import PageHeader from '@/components/PageHeader';
import { TableWrap, Td, Th, EmptyRow } from '@/components/ui';
import { ShieldCheck, ShieldOff, UserPlus, X, Pencil } from 'lucide-react';

const emptyForm = {
  email: '',
  full_name: '',
  password: '',
  role: 'user' as UserRole,
  auth_type: 'local' as 'local' | 'domain',
  employee_code: '',
  department: '',
  position: '',
};

const emptyEdit = { userId: '', email: '', full_name: '', password: '' };

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Quản trị viên (quản lý tài khoản)',
  user: 'Người dùng (sửa + xem dữ liệu)',
};

function mapError(msg: string): string {
  if (msg.includes('Email này đã được sử dụng')) return msg;
  if (msg.includes('Mật khẩu')) return msg;
  if (msg.includes('Email không hợp lệ')) return msg;
  if (msg.includes('họ tên')) return msg;
  return 'Không thực hiện được. Vui lòng kiểm tra lại thông tin.';
}

export default function RolesPage() {
  const { isAdmin, profile: myProfile, refreshProfile } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState<typeof emptyEdit | null>(null);
  const [editSaving, setEditSaving] = useState(false);

  const load = useCallback(async () => {
    const { data, error: err } = await supabase.from('profiles').select('*').order('email');
    if (err) {
      setError('Không tải được danh sách người dùng');
      console.error(err);
    } else if (data) {
      setProfiles(data);
      setError(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSaving(true);
    const session = await supabase.auth.getSession();
    const token = session.data.session?.access_token ?? '';
    const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({
        action: 'create',
        email: form.email,
        password: form.password,
        fullName: form.full_name,
        role: form.role,
        authType: form.auth_type,
        employeeCode: form.employee_code || null,
        department: form.department || null,
        position: form.position || null,
      }),
    });
    const body = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(mapError(body.error || ''));
      return;
    }
    setShowForm(false);
    setForm(emptyForm);
    setNotice(`Đã tạo tài khoản ${form.email.trim()} với quyền ${form.role === 'admin' ? 'quản trị viên' : 'người dùng'}.`);
    await load();
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError(null);
    setNotice(null);
    setEditSaving(true);
    const session = await supabase.auth.getSession();
    const token = session.data.session?.access_token ?? '';
    const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({
        action: 'update',
        userId: editing.userId,
        email: editing.email,
        fullName: editing.full_name,
        password: editing.password,
      }),
    });
    const body = await res.json().catch(() => ({}));
    setEditSaving(false);
    if (!res.ok) {
      setError(mapError(body.error || ''));
      return;
    }
    setEditing(null);
    setNotice('Đã cập nhật thông tin đăng nhập.');
    await load();
    await refreshProfile();
  };

  const changeRole = async (p: Profile, role: UserRole) => {
    setError(null);
    const { error: rpcErr } = await supabase.rpc('set_user_role', { p_user_id: p.id, p_role: role });
    if (rpcErr) {
      setError('Không đổi được quyền. Chỉ quản trị viên mới thực hiện được thao tác này.');
      return;
    }
    await load();
    await refreshProfile();
  };

  if (!isAdmin) {
    return (
      <div>
        <PageHeader title="Phân quyền" />
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-sm text-amber-800">
          Bạn không có quyền truy cập trang này. Chỉ quản trị viên mới xem và phân quyền được.
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Phân quyền người dùng"
        description="Quản trị viên quản lý tài khoản; người dùng được sửa và xem dữ liệu kho"
        action={
          <button
            type="button"
            onClick={() => {
              setShowForm((s) => !s);
              setEditing(null);
              setError(null);
              setNotice(null);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition shadow-sm"
          >
            {showForm ? <X size={16} /> : <UserPlus size={16} />}
            {showForm ? 'Đóng' : 'Thêm nhân viên kho'}
          </button>
        }
      />

      {error && <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="mb-4 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

      {showForm && (
        <form onSubmit={createUser} className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Email đăng nhập *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="ten@thp.vn"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Mật khẩu *</label>
              <input
                type="text"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Tối thiểu 8 ký tự, gồm chữ hoa/chữ thường/số"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Họ tên *</label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Quyền *</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              >
                <option value="user">Người dùng (sửa + xem dữ liệu)</option>
                <option value="admin">Quản trị viên (quản lý tài khoản)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Loại tài khoản</label>
              <select
                value={form.auth_type}
                onChange={(e) => setForm({ ...form, auth_type: e.target.value as 'local' | 'domain' })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              >
                <option value="local">Nội bộ (local)</option>
                <option value="domain">Domain</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Mã nhân viên (không bắt buộc)</label>
              <input
                type="text"
                value={form.employee_code}
                onChange={(e) => setForm({ ...form, employee_code: e.target.value })}
                placeholder="VD: NV-011"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Phòng ban (không bắt buộc)</label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Chức vụ (không bắt buộc)</label>
              <input
                type="text"
                value={form.position}
                onChange={(e) => setForm({ ...form, position: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              />
            </div>
          </div>
          <p className="text-xs text-slate-500">
            Nếu nhập mã nhân viên, người này cũng được thêm vào danh mục Nhân viên &amp; phòng ban để chọn khi lập phiếu.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setForm(emptyForm);
              }}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition disabled:opacity-50"
            >
              {saving ? 'Đang tạo...' : 'Tạo tài khoản'}
            </button>
          </div>
        </form>
      )}

      {editing && (
        <form onSubmit={saveEdit} className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-800">Sửa thông tin đăng nhập</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Email mới (bỏ trống nếu giữ nguyên)</label>
              <input
                type="email"
                value={editing.email}
                onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Mật khẩu mới (bỏ trống nếu giữ nguyên)</label>
              <input
                type="text"
                minLength={6}
                value={editing.password}
                onChange={(e) => setEditing({ ...editing, password: e.target.value })}
                placeholder="Ít nhất 6 ký tự"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Họ tên</label>
              <input
                type="text"
                value={editing.full_name}
                onChange={(e) => setEditing({ ...editing, full_name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={editSaving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition disabled:opacity-50"
            >
              {editSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      )}

      <TableWrap loading={loading}>
        <thead>
          <tr>
            <Th>Email</Th>
            <Th>Tên</Th>
            <Th>Loại tài khoản</Th>
            <Th>Quyền</Th>
            <Th className="text-right">Thao tác</Th>
          </tr>
        </thead>
        <tbody>
          {profiles.length === 0 ? (
            <EmptyRow colSpan={5} label="Chưa có người dùng nào." />
          ) : (
            profiles.map((p) => {
              const isSelf = p.id === myProfile?.id;
              return (
                <tr key={p.id} className="hover:bg-slate-50 transition">
                  <Td className="font-medium text-slate-900">{p.email}</Td>
                  <Td>{p.full_name || '—'}</Td>
                  <Td>
                    <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-medium bg-sky-50 text-sky-700">
                      {p.auth_type === 'domain' ? 'Domain' : 'Nội bộ (local)'}
                    </span>
                  </Td>
                  <Td>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                        p.role === 'admin' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      {p.role === 'admin' ? <ShieldCheck size={12} /> : <ShieldOff size={12} />}
                      {ROLE_LABELS[p.role]}
                    </span>
                  </Td>
                  <Td>
                    <div className="flex items-center justify-end gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing({ userId: p.id, email: '', full_name: p.full_name || '', password: '' });
                          setShowForm(false);
                          setError(null);
                          setNotice(null);
                        }}
                        className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-slate-50 text-slate-600 hover:bg-slate-100 transition font-medium"
                      >
                        <Pencil size={12} />
                        Sửa đăng nhập
                      </button>
                      {p.role === 'user' ? (
                        <button
                          type="button"
                          onClick={() => changeRole(p, 'admin')}
                          className="text-xs px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition font-medium"
                        >
                          Lên quản trị viên
                        </button>
                      ) : (
                        !isSelf && (
                          <button
                            type="button"
                            onClick={() => changeRole(p, 'user')}
                            className="text-xs px-3 py-1.5 rounded-lg bg-slate-50 text-slate-600 hover:bg-slate-100 transition font-medium"
                          >
                            Về người dùng
                          </button>
                        )
                      )}
                      {isSelf && <span className="text-xs text-slate-400">(bạn)</span>}
                    </div>
                  </Td>
                </tr>
              );
            })
          )}
        </tbody>
      </TableWrap>
    </div>
  );
}
