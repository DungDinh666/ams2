import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Person, PersonRole } from '@/lib/types';
import { PERSON_ROLE_LABELS } from '@/lib/types';
import PageHeader from '@/components/PageHeader';
import Modal from '@/components/Modal';
import { AddButton, DeleteButton, EditButton, EmptyRow, SearchInput, TableWrap, Td, Th } from '@/components/ui';

const roleColors: Record<PersonRole, string> = {
  issuer: 'bg-amber-100 text-amber-700',
  receiver: 'bg-blue-100 text-blue-700',
  both: 'bg-emerald-100 text-emerald-700',
};

const roleOptions = (Object.keys(PERSON_ROLE_LABELS) as PersonRole[]).map((r) => ({
  value: r,
  label: PERSON_ROLE_LABELS[r],
}));

type FormValues = Record<string, string | number | boolean | null | undefined>;

export default function PersonsPage() {
  const [persons, setPersons] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<{ mode: 'add' | 'edit'; initial?: FormValues; id?: string } | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('persons').select('*').order('full_name');
    if (error) console.error(error);
    else if (data) setPersons(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (values: Record<string, string | number | boolean>) => {
    const payload = {
      full_name: String(values.full_name ?? '').trim(),
      role: String(values.role ?? 'both'),
      employee_code: String(values.employee_code ?? '').trim() || null,
      department: String(values.department ?? '').trim() || null,
      position: String(values.position ?? '').trim() || null,
      phone: String(values.phone ?? '').trim() || null,
    };
    if (modal?.mode === 'add') {
      const { error } = await supabase.from('persons').insert(payload);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('persons').update(payload).eq('id', modal!.id!);
      if (error) throw error;
    }
    await load();
  };

  const handleDelete = async (p: Person) => {
    if (!window.confirm(`Xóa "${p.full_name}"? Lịch sử giao dịch liên quan cũng sẽ bị xóa.`)) return;
    const { error } = await supabase.from('persons').delete().eq('id', p.id);
    if (error) {
      window.alert('Không thể xóa: ' + error.message);
      return;
    }
    await load();
  };

  const filtered = persons.filter(
    (p) =>
      p.full_name.toLowerCase().includes(search.toLowerCase()) ||
      (p.employee_code ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (p.department ?? '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader title="Nhân viên & phòng ban" description="Danh sách nhân viên để chọn nhanh khi lập phiếu cấp phát" />
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Tìm theo tên, mã NV hoặc phòng ban..." />
        <AddButton label="Thêm nhân viên" onClick={() => setModal({ mode: 'add' })} />
      </div>
      <TableWrap loading={loading}>
        <thead>
          <tr>
            <Th>Mã NV</Th>
            <Th>Họ tên</Th>
            <Th>Vai trò</Th>
            <Th>Phòng ban</Th>
            <Th>Chức vụ</Th>
            <Th>Điện thoại</Th>
            <Th className="text-right">Thao tác</Th>
          </tr>
        </thead>
        <tbody>
          {filtered.length === 0 ? (
            <EmptyRow colSpan={7} label="Chưa có nhân viên nào. Nhấn 'Thêm nhân viên' để bắt đầu." />
          ) : (
            filtered.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50 transition">
                <Td className="font-mono text-slate-600">{p.employee_code ?? '—'}</Td>
                <Td className="font-medium text-slate-900">{p.full_name}</Td>
                <Td>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${roleColors[p.role]}`}>
                    {PERSON_ROLE_LABELS[p.role]}
                  </span>
                </Td>
                <Td>{p.department ?? '—'}</Td>
                <Td>{p.position ?? '—'}</Td>
                <Td>{p.phone ?? '—'}</Td>
                <Td>
                  <div className="flex items-center justify-end gap-1">
                    <EditButton onClick={() => setModal({ mode: 'edit', id: p.id, initial: { ...p } })} />
                    <DeleteButton onClick={() => handleDelete(p)} />
                  </div>
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </TableWrap>

      {modal && (
        <Modal
          title={modal.mode === 'add' ? 'Thêm nhân viên' : 'Sửa thông tin nhân viên'}
          fields={[
            { name: 'full_name', label: 'Họ tên', type: 'text', required: true, placeholder: 'VD: Nguyễn Văn A' },
            { name: 'employee_code', label: 'Mã nhân viên', type: 'text', placeholder: 'VD: NV-011' },
            { name: 'role', label: 'Vai trò', type: 'select', options: roleOptions },
            { name: 'department', label: 'Phòng ban', type: 'text', placeholder: 'VD: Phòng hành chính' },
            { name: 'position', label: 'Chức vụ', type: 'text', placeholder: 'VD: Nhân viên / Trưởng phòng' },
            { name: 'phone', label: 'Điện thoại', type: 'text', placeholder: 'VD: 0901234567' },
          ]}
          initial={modal.initial}
          onClose={() => setModal(null)}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}
