import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Category, Supplier, StockIn } from '@/lib/types';
import PageHeader from '@/components/PageHeader';
import Modal from '@/components/Modal';
import { AddButton, DeleteButton, EmptyRow, SearchInput, TableWrap, Td, Th } from '@/components/ui';

type FormValues = Record<string, string | number | boolean | null | undefined>;

type StockInRow = StockIn & {
  categories: { name: string; unit: string } | null;
  suppliers: { name: string } | null;
};

export default function StockInPage() {
  const [stockIns, setStockIns] = useState<StockInRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<{ initial?: FormValues; id?: string } | null>(null);

  const load = useCallback(async () => {
    const [siRes, catRes, supRes] = await Promise.all([
      supabase
        .from('stock_in')
        .select('*, categories(name, unit), suppliers(name)')
        .order('in_date', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase.from('categories').select('*').order('name'),
      supabase.from('suppliers').select('*').order('name'),
    ]);
    if (siRes.data) setStockIns(siRes.data as unknown as StockInRow[]);
    if (catRes.data) setCategories(catRes.data);
    if (supRes.data) setSuppliers(supRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (values: FormValues) => {
    const categoryId = String(values.category_id);
    const quantity = Number(values.quantity);
    const cat = categories.find((c) => c.id === categoryId);

    const payload = {
      category_id: categoryId,
      quantity,
      in_date: String(values.in_date || new Date().toISOString().slice(0, 10)),
      supplier_id: values.supplier_id ? String(values.supplier_id) : null,
      unit_price: values.unit_price === '' || values.unit_price === undefined ? null : Number(values.unit_price),
      note: String(values.note ?? '').trim() || null,
    };

    if (!modal?.id) {
      const { error } = await supabase.from('stock_in').insert(payload);
      if (error) throw error;
      if (cat) {
        const { error: e2 } = await supabase
          .from('categories')
          .update({ stock: cat.stock + quantity })
          .eq('id', categoryId);
        if (e2) throw e2;
      }
    } else {
      const old = stockIns.find((s) => s.id === modal.id);
      const diff = quantity - (old?.quantity ?? 0);
      const { error } = await supabase.from('stock_in').update(payload).eq('id', modal.id);
      if (error) throw error;
      if (cat && diff !== 0) {
        const { error: e2 } = await supabase
          .from('categories')
          .update({ stock: cat.stock + diff })
          .eq('id', categoryId);
        if (e2) throw e2;
      }
    }
    await load();
  };

  const handleDelete = async (s: StockInRow) => {
    if (!window.confirm('Xóa phiếu nhập kho này? Tồn kho sẽ giảm đi tương ứng.')) return;
    const cat = categories.find((c) => c.id === s.category_id);
    if (cat) {
      await supabase
        .from('categories')
        .update({ stock: Math.max(0, cat.stock - s.quantity) })
        .eq('id', cat.id);
    }
    const { error } = await supabase.from('stock_in').delete().eq('id', s.id);
    if (error) {
      window.alert('Không thể xóa: ' + error.message);
      return;
    }
    await load();
  };

  const filtered = stockIns.filter(
    (s) =>
      (s.categories?.name ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (s.suppliers?.name ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const categoryOptions = categories.map((c) => ({ value: c.id, label: `${c.name} (tồn: ${c.stock} ${c.unit})` }));
  const supplierOptions = [{ value: '', label: '— Không chọn —' }, ...suppliers.map((s) => ({ value: s.id, label: s.name }))];

  return (
    <div>
      <PageHeader title="Nhập kho" description="Ghi nhận nhập thêm vật tư, hàng mua về" />
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Tìm theo vật tư hoặc nhà cung cấp..." />
        <AddButton label="Tạo phiếu nhập" onClick={() => setModal({})} />
      </div>
      <TableWrap loading={loading}>
        <thead>
          <tr>
            <Th>Ngày nhập</Th>
            <Th>Vật tư</Th>
            <Th className="text-right">Số lượng</Th>
            <Th>Nhà cung cấp</Th>
            <Th className="text-right">Đơn giá</Th>
            <Th>Liên kết đơn mua</Th>
            <Th className="text-right">Thao tác</Th>
          </tr>
        </thead>
        <tbody>
          {filtered.length === 0 ? (
            <EmptyRow colSpan={7} label="Chưa có phiếu nhập kho nào." />
          ) : (
            filtered.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50 transition">
                <Td>{s.in_date}</Td>
                <Td className="font-medium text-slate-900">{s.categories?.name ?? '—'}</Td>
                <Td className="text-right font-semibold">
                  {s.quantity} {s.categories?.unit}
                </Td>
                <Td>{s.suppliers?.name ?? '—'}</Td>
                <Td className="text-right">{s.unit_price ? new Intl.NumberFormat('vi-VN').format(s.unit_price) + ' đ' : '—'}</Td>
                <Td>{s.po_id ? 'Từ đơn mua' : 'Nhập trực tiếp'}</Td>
                <Td>
                  <div className="flex items-center justify-end">
                    {!s.po_id && (
                      <DeleteButton
                        onClick={() => {
                          setModal({
                            id: s.id,
                            initial: {
                              category_id: s.category_id,
                              quantity: s.quantity,
                              in_date: s.in_date,
                              supplier_id: s.supplier_id,
                              unit_price: s.unit_price,
                              note: s.note,
                            },
                          });
                        }}
                      />
                    )}
                    {s.po_id && <span className="text-xs text-slate-400">Tự động</span>}
                  </div>
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </TableWrap>

      {modal && (
        <Modal
          title={modal.id ? 'Sửa phiếu nhập' : 'Tạo phiếu nhập kho'}
          fields={[
            { name: 'category_id', label: 'Vật tư', type: 'select', options: categoryOptions, required: true },
            { name: 'quantity', label: 'Số lượng nhập', type: 'number', required: true },
            { name: 'in_date', label: 'Ngày nhập', type: 'date' },
            { name: 'supplier_id', label: 'Nhà cung cấp', type: 'select', options: supplierOptions },
            { name: 'unit_price', label: 'Đơn giá (VNĐ)', type: 'number' },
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
