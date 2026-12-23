import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Supplier } from '@/lib/types';
import PageHeader from '@/components/PageHeader';
import Modal from '@/components/Modal';
import { AddButton, DeleteButton, EditButton, EmptyRow, SearchInput, TableWrap, Td, Th } from '@/components/ui';

type FormValues = Record<string, string | number | boolean | null | undefined>;

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<{ mode: 'add' | 'edit'; initial?: FormValues; id?: string } | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('suppliers').select('*').order('name');
    if (error) console.error(error);
    else if (data) setSuppliers(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (values: RowValues) => {
    const payload = {
      name: String(values.name ?? '').trim(),
      phone: String(values.phone ?? '').trim() || null,
      address: String(values.address ?? '').trim() || null,
      tax_code: String(values.tax_code ?? '').trim() || null,
      note: String(values.note ?? '').trim() || null,
    };
    if (modal?.mode === 'add') {
      const { error } = await supabase.from('suppliers').insert(payload);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('suppliers').update(payload).eq('id', modal!.id!);
      if (error) throw error;
    }
    await load();
  };

  const handleDelete = async (s: Supplier) => {
    if (!window.confirm(`Xóa nhà cung cấp "${s.name}"?`)) return;
    const { error } = await supabase.from('suppliers').delete().eq('id', s.id);
    if (error) {
      window.alert('Không thể xóa: ' + error.message);
      return;
    }
    await load();
  };

  const filtered = suppliers.filter(
    (s) => s.name.toLowerCase().includes(search.toLowerCase()) || (s.phone ?? '').includes(search)
  );

  return (
    <div>
      <PageHeader title="Nhà cung cấp" description="Danh sách đơn vị cung cấp vật tư, đồ bảo hộ" />
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Tìm theo tên hoặc điện thoại..." />
        <AddButton label="Thêm nhà cung cấp" onClick={() => setModal({ mode: 'add' })} />
      </div>
      <TableWrap loading={loading}>
        <thead>
          <tr>
            <Th>Tên nhà cung cấp</Th>
            <Th>Điện thoại</Th>
            <Th>Địa chỉ</Th>
            <Th>Mã số thuế</Th>
            <Th>Ghi chú</Th>
            <Th className="text-right">Thao tác</Th>
          </tr>
        </thead>
        <tbody>
          {filtered.length === 0 ? (
            <EmptyRow colSpan={6} label="Chưa có nhà cung cấp nào." />
          ) : (
            filtered.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50 transition">
                <Td className="font-medium text-slate-900">{s.name}</Td>
                <Td>{s.phone ?? '—'}</Td>
                <Td className="max-w-[220px] truncate">{s.address ?? '—'}</Td>
                <Td>{s.tax_code ?? '—'}</Td>
                <Td className="max-w-[180px] truncate">{s.note ?? '—'}</Td>
                <Td>
                  <div className="flex items-center justify-end gap-1">
                    <EditButton onClick={() => setModal({ mode: 'edit', id: s.id, initial: { ...s } })} />
                    <DeleteButton onClick={() => handleDelete(s)} />
                  </div>
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </TableWrap>

      {modal && (
        <Modal
          title={modal.mode === 'add' ? 'Thêm nhà cung cấp' : 'Sửa nhà cung cấp'}
          fields={[
            { name: 'name', label: 'Tên nhà cung cấp', type: 'text', required: true, placeholder: 'VD: Công ty TNHH Bảo hộ ABC' },
            { name: 'phone', label: 'Điện thoại', type: 'text' },
            { name: 'address', label: 'Địa chỉ', type: 'text' },
            { name: 'tax_code', label: 'Mã số thuế', type: 'text' },
            { name: 'note', label: 'Ghi chú', type: 'textarea' },
          ]}
          initial={modal.initial}
          onClose={() => setModal(null)}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}

type RowValues = Record<string, string | number | boolean | null | undefined>;
