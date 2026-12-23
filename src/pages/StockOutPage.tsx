import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Category, Person, IssueVoucher, IssueVoucherItem } from '@/lib/types';
import { DELIVERY_STATUS_LABELS } from '@/lib/types';
import PageHeader from '@/components/PageHeader';
import IssueVoucherForm, { type VoucherDraft } from '@/components/IssueVoucherForm';
import VoucherPrintPreview, { type VoucherPrintData } from '@/components/VoucherPrintPreview';
import { AddButton, DeleteButton, EditButton, EmptyRow, SearchInput, TableWrap, Td, Th } from '@/components/ui';
import { Printer, Paperclip } from 'lucide-react';

type VoucherRow = IssueVoucher & { items?: IssueVoucherItem[] };

const statusColors: Record<string, string> = {
  pending: 'bg-slate-100 text-slate-600',
  delivering: 'bg-amber-100 text-amber-700',
  delivered: 'bg-blue-100 text-blue-700',
  received: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-700',
};

export default function StockOutPage() {
  const [vouchers, setVouchers] = useState<VoucherRow[]>([]);
  const [items, setItems] = useState<IssueVoucherItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [persons, setPersons] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<{ initial?: VoucherDraft; id?: string } | null>(null);
  const [printing, setPrinting] = useState<VoucherPrintData | null>(null);

  const load = useCallback(async () => {
    const [vRes, iRes, cRes, pRes] = await Promise.all([
      supabase.from('issue_vouchers').select('*').order('voucher_date', { ascending: false }).order('created_at', { ascending: false }),
      supabase.from('issue_voucher_items').select('*, categories(name)'),
      supabase.from('categories').select('*').order('name'),
      supabase.from('persons').select('*').order('full_name'),
    ]);
    if (vRes.data) setVouchers(vRes.data as VoucherRow[]);
    if (iRes.data) setItems(iRes.data as unknown as IssueVoucherItem[]);
    if (cRes.data) setCategories(cRes.data);
    if (pRes.data) setPersons(pRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const nextCode = () => {
    const year = new Date().getFullYear();
    const count = vouchers.filter((v) => v.code.includes(`/${year}`)).length + 1;
    return `CP-${String(count).padStart(4, '0')}/${year}`;
  };

  const handleUpload = async (voucherId: string, file: File): Promise<{ url: string; name: string } | null> => {
    const ext = file.name.includes('.') ? file.name.split('.').pop() : 'dat';
    const path = `${voucherId}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('attachments').upload(path, file);
    if (error) throw new Error('Không tải được file lên: ' + error.message);
    const { data: urlData } = supabase.storage.from('attachments').getPublicUrl(path);
    return { url: urlData.publicUrl, name: file.name };
  };

  const handleSubmit = async (draft: VoucherDraft, file: File | null) => {
    // check stock for each item
    for (const it of draft.items) {
      const cat = categories.find((c) => c.id === it.category_id);
      if (cat && it.quantity > cat.stock) {
        throw new Error(`Vật tư "${cat.name}" không đủ tồn kho (còn ${cat.stock} ${cat.unit})`);
      }
    }

    const payload = {
      code: draft.code.trim(),
      voucher_date: draft.voucher_date || new Date().toISOString().slice(0, 10),
      person_id: draft.person_id || null,
      employee_code: draft.employee_code.trim() || null,
      full_name: draft.full_name.trim(),
      department: draft.department.trim() || null,
      position: draft.position.trim() || null,
      requested_by: draft.requested_by.trim() || null,
      approved_by: draft.approved_by.trim() || null,
      warehouse_keeper: draft.warehouse_keeper.trim() || null,
      deliverer: draft.deliverer.trim() || null,
      receiver_name: draft.receiver_name.trim() || draft.full_name.trim(),
      receiver_confirmed: draft.receiver_confirmed,
      delivery_status: draft.delivery_status,
      note: draft.note.trim() || null,
    };

    let voucherId = modal?.id;
    if (modal?.id) {
      const { error } = await supabase.from('issue_vouchers').update(payload).eq('id', modal.id);
      if (error) throw error;
      const { error: delErr } = await supabase.from('issue_voucher_items').delete().eq('voucher_id', modal.id);
      if (delErr) throw delErr;
    } else {
      const { data, error } = await supabase.from('issue_vouchers').insert(payload).select('id').maybeSingle();
      if (error) throw error;
      voucherId = data?.id;
    }

    if (voucherId && draft.items.length > 0) {
      const { error: itemErr } = await supabase.from('issue_voucher_items').insert(
        draft.items.map((i) => ({ voucher_id: voucherId, category_id: i.category_id, quantity: i.quantity, unit: i.unit }))
      );
      if (itemErr) throw itemErr;
      // deduct stock
      for (const i of draft.items) {
        const cat = categories.find((c) => c.id === i.category_id);
        if (cat) {
          await supabase
            .from('categories')
            .update({ stock: cat.stock - i.quantity })
            .eq('id', i.category_id);
        }
      }
      // also record in transactions for reports
      const person = persons.find((p) => p.id === draft.person_id);
      const { error: txErr } = await supabase.from('transactions').insert(
        draft.items.map((i) => ({
          type: 'issue',
          category_id: i.category_id,
          person_id: draft.person_id || persons[0]?.id,
          issuer_id: null,
          quantity: i.quantity,
          transaction_date: payload.voucher_date,
          reason: `Phiếu ${draft.code}: ${payload.receiver_name}`,
          note: 'Từ phiếu cấp phát',
        }))
      );
      if (txErr && person) throw txErr;
    }

    if (file && voucherId) {
      const up = await handleUpload(voucherId, file);
      if (up) {
        await supabase.from('issue_vouchers').update({ attachment_url: up.url, attachment_name: up.name }).eq('id', voucherId);
      }
    }

    await load();
  };

  const handleDelete = async (v: VoucherRow) => {
    if (!window.confirm(`Xóa phiếu "${v.code}"? Danh sách vật tư trong phiếu cũng bị xóa.`)) return;
    const { error } = await supabase.from('issue_vouchers').delete().eq('id', v.id);
    if (error) {
      window.alert('Không thể xóa: ' + error.message);
      return;
    }
    await load();
  };

  const openPrint = (v: VoucherRow) => {
    const vItems = items.filter((i) => i.voucher_id === v.id);
    setPrinting({
      code: v.code,
      voucher_date: v.voucher_date,
      employee_code: v.employee_code,
      full_name: v.full_name,
      department: v.department,
      position: v.position,
      requested_by: v.requested_by,
      approved_by: v.approved_by,
      warehouse_keeper: v.warehouse_keeper,
      deliverer: v.deliverer,
      receiver_name: v.receiver_name,
      receiver_confirmed: v.receiver_confirmed,
      delivery_status: v.delivery_status,
      note: v.note,
      attachment_name: v.attachment_name,
      items: vItems.map((i) => ({
        name: (i as unknown as { categories?: { name?: string } }).categories?.name ?? '',
        quantity: i.quantity,
        unit: i.unit ?? '',
      })),
    });
  };

  const filtered = vouchers.filter(
    (v) =>
      v.code.toLowerCase().includes(search.toLowerCase()) ||
      v.full_name.toLowerCase().includes(search.toLowerCase()) ||
      (v.department ?? '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader title="Phiếu cấp phát" description="Lập phiếu cấp phát vật tư, đồ bảo hộ đầy đủ chữ ký và đính kèm biên bản" />
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Tìm theo mã phiếu, tên hoặc phòng ban..." />
        <AddButton label="Tạo phiếu cấp phát" onClick={() => setModal({})} />
      </div>
      <TableWrap loading={loading}>
        <thead>
          <tr>
            <Th>Mã phiếu</Th>
            <Th>Ngày</Th>
            <Th>Người nhận</Th>
            <Th>Phòng ban / Chức vụ</Th>
            <Th className="text-right">Số mặt hàng</Th>
            <Th>Phê duyệt</Th>
            <Th>Tình trạng</Th>
            <Th className="text-right">Thao tác</Th>
          </tr>
        </thead>
        <tbody>
          {filtered.length === 0 ? (
            <EmptyRow colSpan={8} label="Chưa có phiếu cấp phát nào. Nhấn 'Tạo phiếu cấp phát' để bắt đầu." />
          ) : (
            filtered.map((v) => {
              const vItems = items.filter((i) => i.voucher_id === v.id);
              return (
                <tr key={v.id} className="hover:bg-slate-50 transition">
                  <Td className="font-mono font-semibold text-blue-700">{v.code}</Td>
                  <Td>{v.voucher_date}</Td>
                  <Td className="font-medium text-slate-900">{v.full_name}</Td>
                  <Td>
                    {v.department ?? '—'}
                    {v.position ? ` / ${v.position}` : ''}
                  </Td>
                  <Td className="text-right">{vItems.length}</Td>
                  <Td>{v.approved_by ?? '—'}</Td>
                  <Td>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${statusColors[v.delivery_status]}`}>
                      {DELIVERY_STATUS_LABELS[v.delivery_status]}
                    </span>
                    {v.receiver_confirmed && <div className="text-xs text-emerald-600 mt-0.5">Đã xác nhận nhận</div>}
                  </Td>
                  <Td>
                    <div className="flex items-center justify-end gap-1">
                      {v.attachment_name && (
                        <a
                          href={v.attachment_url ?? '#'}
                          target="_blank"
                          rel="noreferrer"
                          title={`Xem file: ${v.attachment_name}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition"
                        >
                          <Paperclip size={16} />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => openPrint(v)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition"
                        title="In phiếu"
                      >
                        <Printer size={16} />
                      </button>
                      <EditButton
                        onClick={() => {
                          setModal({
                            id: v.id,
                            initial: {
                              code: v.code,
                              voucher_date: v.voucher_date,
                              person_id: v.person_id ?? '',
                              employee_code: v.employee_code ?? '',
                              full_name: v.full_name,
                              department: v.department ?? '',
                              position: v.position ?? '',
                              requested_by: v.requested_by ?? '',
                              approved_by: v.approved_by ?? '',
                              warehouse_keeper: v.warehouse_keeper ?? '',
                              deliverer: v.deliverer ?? '',
                              receiver_name: v.receiver_name ?? '',
                              receiver_confirmed: v.receiver_confirmed,
                              delivery_status: v.delivery_status,
                              note: v.note ?? '',
                              attachment_url: v.attachment_url,
                              attachment_name: v.attachment_name,
                              items: vItems.map((i) => ({ ...i })),
                            },
                          });
                        }}
                      />
                      <DeleteButton onClick={() => handleDelete(v)} />
                    </div>
                  </Td>
                </tr>
              );
            })
          )}
        </tbody>
      </TableWrap>

      {modal && (
        <IssueVoucherForm
          key={modal.id ?? 'new'}
          categories={categories}
          persons={persons}
          nextCode={nextCode()}
          initial={modal.initial}
          onClose={() => setModal(null)}
          onSubmit={(draft, file) => handleSubmit(draft, file)}
        />
      )}

      {printing && <VoucherPrintPreview data={printing} onClose={() => setPrinting(null)} />}
    </div>
  );
}
