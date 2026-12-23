import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import type { PurchaseOrder, PurchaseOrderItem, Category, Supplier } from '@/lib/types';
import PageHeader from '@/components/PageHeader';
import Modal from '@/components/Modal';
import { AddButton, DeleteButton, EditButton, EmptyRow, TableWrap, Td, Th } from '@/components/ui';
import { Plus, Trash2, ShoppingCart, PackageCheck } from 'lucide-react';

type FormValues = Record<string, string | number | boolean | null | undefined>;

interface CartLine {
  category_id: string;
  quantity: number;
  unit_price: number | null;
}

const STATUS_LABELS: Record<PurchaseOrder['status'], string> = {
  draft: 'Nháp',
  ordered: 'Đã đặt hàng',
  received: 'Đã nhận hàng',
};

const statusColors: Record<PurchaseOrder['status'], string> = {
  draft: 'bg-slate-100 text-slate-600',
  ordered: 'bg-blue-100 text-blue-700',
  received: 'bg-emerald-100 text-emerald-700',
};

export default function PurchaseOrdersPage() {
  const { isAdmin } = useAuth();
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [items, setItems] = useState<PurchaseOrderItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<{ mode: 'add' | 'edit'; id?: string; initial?: FormValues; lines?: CartLine[] } | null>(null);

  const load = useCallback(async () => {
    const [poRes, itRes, catRes, supRes] = await Promise.all([
      supabase.from('purchase_orders').select('*, suppliers(name)').order('order_date', { ascending: false }),
      supabase.from('purchase_order_items').select('*, categories(name, unit)'),
      supabase.from('categories').select('*').order('name'),
      supabase.from('suppliers').select('*').order('name'),
    ]);
    if (poRes.data) setOrders(poRes.data as unknown as (PurchaseOrder & { suppliers: { name: string } | null })[]);
    if (itRes.data) setItems(itRes.data as unknown as PurchaseOrderItem[]);
    if (catRes.data) setCategories(catRes.data);
    if (supRes.data) setSuppliers(supRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (values: FormValues, lines: CartLine[]) => {
    if (!modal) return;
    const payload = {
      supplier_id: values.supplier_id ? String(values.supplier_id) : null,
      order_date: String(values.order_date || new Date().toISOString().slice(0, 10)),
      status: String(values.status || 'draft'),
      note: String(values.note ?? '').trim() || null,
    };
    let poId = modal.id;
    if (modal.mode === 'add') {
      const { data, error } = await supabase.from('purchase_orders').insert(payload).select('id').maybeSingle();
      if (error) throw error;
      poId = data?.id;
    } else {
      const { error } = await supabase.from('purchase_orders').update(payload).eq('id', modal.id!);
      if (error) throw error;
      const { error: delErr } = await supabase.from('purchase_order_items').delete().eq('po_id', modal.id!);
      if (delErr) throw delErr;
    }
    if (lines.length > 0 && poId) {
      const { error } = await supabase.from('purchase_order_items').insert(
        lines.map((l) => ({ po_id: poId, category_id: l.category_id, quantity: l.quantity, unit_price: l.unit_price }))
      );
      if (error) throw error;
    }
    await load();
  };

  const handleDelete = async (po: PurchaseOrder) => {
    if (!window.confirm('Xóa đơn mua hàng này? Các chi tiết bên trong cũng sẽ bị xóa.')) return;
    const { error } = await supabase.from('purchase_orders').delete().eq('id', po.id);
    if (error) {
      window.alert('Không thể xóa: ' + error.message);
      return;
    }
    await load();
  };

  const handleReceive = async (po: PurchaseOrder) => {
    if (!window.confirm('Nhận hàng cho đơn này? Tồn kho sẽ được cộng thêm tương ứng.')) return;
    const poItems = items.filter((i) => i.po_id === po.id);
    for (const it of poItems) {
      await supabase.from('stock_in').insert({
        category_id: it.category_id,
        quantity: it.quantity,
        po_id: po.id,
        supplier_id: po.supplier_id,
        unit_price: it.unit_price,
        note: 'Nhận hàng từ đơn mua',
      });
      const cat = categories.find((c) => c.id === it.category_id);
      if (cat) {
        await supabase
          .from('categories')
          .update({ stock: cat.stock + it.quantity })
          .eq('id', it.category_id);
      }
    }
    await supabase.from('purchase_orders').update({ status: 'received' }).eq('id', po.id);
    await load();
  };

  const poWithSupplier = orders as unknown as (PurchaseOrder & { suppliers: { name: string } | null })[];

  return (
    <div>
      <PageHeader title="Mua hàng" description="Quản lý đơn đặt hàng với nhà cung cấp" />
      <div className="flex justify-end mb-4">
        <AddButton label="Tạo đơn mua" onClick={() => setModal({ mode: 'add' })} />
      </div>
      <TableWrap loading={loading}>
        <thead>
          <tr>
            <Th>Ngày đặt</Th>
            <Th>Nhà cung cấp</Th>
            <Th>Số mặt hàng</Th>
            <Th className="text-right">Tổng giá trị</Th>
            <Th>Trạng thái</Th>
            <Th className="text-right">Thao tác</Th>
          </tr>
        </thead>
        <tbody>
          {poWithSupplier.length === 0 ? (
            <EmptyRow colSpan={6} label="Chưa có đơn mua hàng nào." />
          ) : (
            poWithSupplier.map((po) => {
              const poItems = items.filter((i) => i.po_id === po.id);
              const total = poItems.reduce((s, i) => s + i.quantity * (i.unit_price ?? 0), 0);
              return (
                <tr key={po.id} className="hover:bg-slate-50 transition">
                  <Td>{po.order_date}</Td>
                  <Td className="font-medium text-slate-900">{po.suppliers?.name ?? '—'}</Td>
                  <Td>{poItems.length}</Td>
                  <Td className="text-right">{new Intl.NumberFormat('vi-VN').format(total)} đ</Td>
                  <Td>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusColors[po.status]}`}>
                      {STATUS_LABELS[po.status]}
                    </span>
                  </Td>
                  <Td>
                    <div className="flex items-center justify-end gap-1">
                      {isAdmin && po.status !== 'received' && (
                        <button
                          type="button"
                          onClick={() => handleReceive(po)}
                          title="Nhận hàng"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition"
                        >
                          <PackageCheck size={16} />
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() =>
                            setModal({
                              mode: 'edit',
                              id: po.id,
                              initial: { supplier_id: po.supplier_id, order_date: po.order_date, status: po.status, note: po.note },
                              lines: poItems.map((i) => ({ category_id: i.category_id, quantity: i.quantity, unit_price: i.unit_price })),
                            })
                          }
                          title="Sửa"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition"
                        >
                          <EditButton onClick={() => {}} />
                        </button>
                      )}
                      {isAdmin && <DeleteButton onClick={() => handleDelete(po)} />}
                    </div>
                  </Td>
                </tr>
              );
            })
          )}
        </tbody>
      </TableWrap>

      {modal && (
        <PurchaseOrderForm
          key={modal.id ?? 'new'}
          suppliers={suppliers}
          categories={categories}
          initial={modal.initial}
          initialLines={modal.lines ?? []}
          onClose={() => setModal(null)}
          onSubmit={(v, lines) => handleSubmit(v, lines)}
        />
      )}
    </div>
  );
}

function PurchaseOrderForm({
  suppliers,
  categories,
  initial,
  initialLines,
  onClose,
  onSubmit,
}: {
  suppliers: Supplier[];
  categories: Category[];
  initial?: FormValues;
  initialLines: CartLine[];
  onClose: () => void;
  onSubmit: (v: FormValues, lines: CartLine[]) => Promise<void>;
}) {
  const [supplierId, setSupplierId] = useState(String(initial?.supplier_id ?? ''));
  const [orderDate, setOrderDate] = useState(String(initial?.order_date ?? new Date().toISOString().slice(0, 10)));
  const [status, setStatus] = useState(String(initial?.status ?? 'draft'));
  const [note, setNote] = useState(String(initial?.note ?? ''));
  const [lines, setLines] = useState<CartLine[]>(initialLines);
  const [pickCat, setPickCat] = useState('');
  const [pickQty, setPickQty] = useState<number>(1);
  const [pickPrice, setPickPrice] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addLine = () => {
    if (!pickCat || pickQty <= 0) return;
    setLines((prev) => [
      ...prev.filter((l) => l.category_id !== pickCat),
      { category_id: pickCat, quantity: pickQty, unit_price: pickPrice > 0 ? pickPrice : null },
    ]);
    setPickCat('');
    setPickQty(1);
    setPickPrice(0);
  };

  const total = lines.reduce((s, l) => s + l.quantity * (l.unit_price ?? 0), 0);

  const inputCls =
    'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition';

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSubmit({ supplier_id: supplierId, order_date: orderDate, status, note }, lines);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white rounded-t-2xl">
          <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <ShoppingCart size={20} className="text-blue-600" />
            Đơn mua hàng
          </h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
            ✕
          </button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nhà cung cấp</label>
              <select className={inputCls} value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
                <option value="">— Chọn nhà cung cấp —</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Ngày đặt</label>
              <input type="date" className={inputCls} value={orderDate} onChange={(e) => setOrderDate(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Trạng thái</label>
            <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)}>
              {Object.entries(STATUS_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div className="border border-slate-200 rounded-xl p-4">
            <div className="text-sm font-semibold text-slate-700 mb-3">Danh sách hàng cần mua</div>
            <div className="grid grid-cols-12 gap-2 items-end">
              <div className="col-span-5">
                <select className={inputCls} value={pickCat} onChange={(e) => setPickCat(e.target.value)}>
                  <option value="">— Chọn vật tư —</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <input
                  type="number"
                  min={1}
                  className={inputCls}
                  value={pickQty}
                  onChange={(e) => setPickQty(Number(e.target.value))}
                  placeholder="SL"
                />
              </div>
              <div className="col-span-3">
                <input
                  type="number"
                  min={0}
                  className={inputCls}
                  value={pickPrice || ''}
                  onChange={(e) => setPickPrice(Number(e.target.value))}
                  placeholder="Đơn giá"
                />
              </div>
              <div className="col-span-2">
                <button
                  type="button"
                  onClick={addLine}
                  className="w-full px-3 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700 transition flex items-center justify-center"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
            {lines.length > 0 && (
              <ul className="mt-3 divide-y divide-slate-100">
                {lines.map((l) => {
                  const cat = categories.find((c) => c.id === l.category_id);
                  return (
                    <li key={l.category_id} className="py-2 flex items-center justify-between text-sm">
                      <span className="text-slate-700">
                        {cat?.name} — {l.quantity} {cat?.unit} × {new Intl.NumberFormat('vi-VN').format(l.unit_price ?? 0)} đ
                      </span>
                      <button
                        type="button"
                        onClick={() => setLines((prev) => prev.filter((x) => x.category_id !== l.category_id))}
                        className="p-1 text-slate-400 hover:text-red-600 transition"
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {lines.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-200 text-right text-sm font-semibold text-slate-900">
                Tổng: {new Intl.NumberFormat('vi-VN').format(total)} đ
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Ghi chú</label>
            <textarea className={inputCls} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>

          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition"
            >
              {saving ? 'Đang lưu...' : 'Lưu đơn mua'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
