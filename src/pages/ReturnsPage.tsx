import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import type { Category, Person, Transaction } from '@/lib/types';
import PageHeader from '@/components/PageHeader';
import TransactionModal from '@/components/TransactionModal';
import PrintPreview from '@/components/PrintPreview';
import { AddButton, EmptyRow, SearchInput, TableWrap, Td, Th } from '@/components/ui';
import { Undo2, Printer } from 'lucide-react';

type FormValues = Record<string, string | number | boolean | null | undefined>;

type TxRow = Transaction & {
  categories: { name: string; unit: string } | null;
  persons: { full_name: string; department: string | null } | null;
  issuer: { full_name: string } | null;
};

interface PrintData {
  type: 'issue' | 'return';
  date: string;
  itemName: string;
  unit: string;
  quantity: number;
  reason: string | null;
  note: string | null;
  personName: string;
  personDepartment: string | null;
  issuerName: string | null;
}

export default function ReturnsPage() {
  const { isAdmin } = useAuth();
  const [transactions, setTransactions] = useState<TxRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [persons, setPersons] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [printing, setPrinting] = useState<PrintData | null>(null);

  const load = useCallback(async () => {
    const [txRes, catRes, perRes] = await Promise.all([
      supabase
        .from('transactions')
        .select('*, categories(name, unit), persons:persons!transactions_person_id_fkey(full_name, department), issuer:persons!transactions_issuer_id_fkey(full_name)')
        .order('transaction_date', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase.from('categories').select('*').order('name'),
      supabase.from('persons').select('*').order('full_name'),
    ]);
    if (txRes.data) setTransactions((txRes.data as unknown as TxRow[]).filter((t) => t.type === 'return'));
    if (catRes.data) setCategories(catRes.data);
    if (perRes.data) setPersons(perRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (values: FormValues) => {
    const categoryId = String(values.category_id);
    const quantity = Number(values.quantity);
    const cat = categories.find((c) => c.id === categoryId);
    const person = persons.find((p) => p.id === String(values.person_id));
    const issuer = persons.find((p) => p.id === String(values.issuer_id ?? ''));

    const payload = {
      type: 'return' as const,
      category_id: categoryId,
      person_id: String(values.person_id),
      issuer_id: values.issuer_id ? String(values.issuer_id) : null,
      quantity,
      transaction_date: String(values.transaction_date || new Date().toISOString().slice(0, 10)),
      reason: String(values.reason ?? '').trim() || null,
      note: String(values.note ?? '').trim() || null,
    };

    const { error } = await supabase.from('transactions').insert(payload);
    if (error) throw error;
    if (cat) {
      await supabase
        .from('categories')
        .update({ stock: cat.stock + quantity })
        .eq('id', categoryId);
    }
    await load();
    setPrinting({
      type: 'return',
      date: payload.transaction_date,
      itemName: cat?.name ?? '',
      unit: cat?.unit ?? '',
      quantity,
      reason: payload.reason,
      note: payload.note,
      personName: person?.full_name ?? '',
      personDepartment: person?.department ?? null,
      issuerName: issuer?.full_name ?? null,
    });
  };

  const filtered = transactions.filter(
    (t) =>
      (t.categories?.name ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (t.persons?.full_name ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const totalReturn = filtered.reduce((s, t) => s + t.quantity, 0);

  return (
    <div>
      <PageHeader title="Thu hồi / hoàn trả" description="Nhận trả lại đồ bảo hộ, vật tư về kho" />
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Tìm theo vật tư hoặc người trả..." />
        <div className="flex items-center gap-4">
          <div className="text-sm text-slate-500">
            Tổng thu hồi: <b className="text-slate-900">{totalReturn}</b>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 active:scale-95 transition shadow-sm"
            >
              <Undo2 size={16} />
              Tạo phiếu thu hồi
            </button>
          )}
        </div>
      </div>
      <TableWrap loading={loading}>
        <thead>
          <tr>
            <Th>Ngày</Th>
            <Th>Vật tư</Th>
            <Th className="text-right">Số lượng thu hồi</Th>
            <Th>Người trả</Th>
            <Th>Phòng ban</Th>
            <Th>Người nhận lại</Th>
            <Th>Lý do</Th>
            <Th className="text-right">In biên bản</Th>
          </tr>
        </thead>
        <tbody>
          {filtered.length === 0 ? (
            <EmptyRow colSpan={8} label="Chưa có giao dịch thu hồi nào." />
          ) : (
            filtered.map((t) => (
              <tr key={t.id} className="hover:bg-slate-50 transition">
                <Td>{t.transaction_date}</Td>
                <Td className="font-medium text-slate-900 flex items-center gap-1">
                  <Undo2 size={14} className="text-emerald-500" />
                  {t.categories?.name ?? '—'}
                </Td>
                <Td className="text-right font-semibold">
                  {t.quantity} {t.categories?.unit}
                </Td>
                <Td>{t.persons?.full_name ?? '—'}</Td>
                <Td>{t.persons?.department ?? '—'}</Td>
                <Td>{t.issuer?.full_name ?? '—'}</Td>
                <Td className="max-w-[200px] truncate">{t.reason ?? '—'}</Td>
                <Td>
                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        setPrinting({
                          type: 'return',
                          date: t.transaction_date,
                          itemName: t.categories?.name ?? '',
                          unit: t.categories?.unit ?? '',
                          quantity: t.quantity,
                          reason: t.reason,
                          note: t.note,
                          personName: t.persons?.full_name ?? '',
                          personDepartment: t.persons?.department ?? null,
                          issuerName: t.issuer?.full_name ?? null,
                        })
                      }
                      className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition"
                      title="In biên bản"
                    >
                      <Printer size={16} />
                    </button>
                  </div>
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </TableWrap>

      {modal && (
        <TransactionModal
          type="return"
          categories={categories}
          persons={persons}
          onClose={() => setModal(false)}
          onSubmit={handleSubmit}
        />
      )}

      {printing && (
        <PrintPreview
          type={printing.type}
          date={printing.date}
          itemName={printing.itemName}
          unit={printing.unit}
          quantity={printing.quantity}
          reason={printing.reason}
          note={printing.note}
          personName={printing.personName}
          personDepartment={printing.personDepartment}
          issuerName={printing.issuerName}
          onClose={() => setPrinting(null)}
        />
      )}
    </div>
  );
}
