import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Handover, Zone, Person, Asset, Category } from '@/lib/types';
import PageHeader from '@/components/PageHeader';
import Modal from '@/components/Modal';
import { AddButton, DeleteButton, EmptyRow, TableWrap, Td, Th } from '@/components/ui';
import { ArrowRightLeft } from 'lucide-react';

type FormValues = Record<string, string | number | boolean | null | undefined>;

type HandoverRow = Handover & {
  assets: { name: string } | null;
  categories: { name: string } | null;
  from_zone: { name: string } | null;
  to_zone: { name: string } | null;
  persons: { full_name: string } | null;
};

export default function HandoversPage() {
  const [handovers, setHandovers] = useState<HandoverRow[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [persons, setPersons] = useState<Person[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<{ initial?: FormValues; id?: string } | null>(null);

  const load = useCallback(async () => {
    const [hRes, zRes, pRes, aRes, cRes] = await Promise.all([
      supabase
        .from('handovers')
        .select('*, assets(name), categories(name), from_zone:zones!handovers_from_zone_id_fkey(name), to_zone:zones!handovers_to_zone_id_fkey(name), persons(full_name)')
        .order('handover_date', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase.from('zones').select('*').order('name'),
      supabase.from('persons').select('*').order('full_name'),
      supabase.from('assets').select('*').order('name'),
      supabase.from('categories').select('*').order('name'),
    ]);
    if (hRes.data) setHandovers(hRes.data as unknown as HandoverRow[]);
    if (zRes.data) setZones(zRes.data);
    if (pRes.data) setPersons(pRes.data);
    if (aRes.data) setAssets(aRes.data);
    if (cRes.data) setCategories(cRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (values: FormValues) => {
    const payload = {
      asset_id: values.asset_id ? String(values.asset_id) : null,
      category_id: values.category_id ? String(values.category_id) : null,
      quantity: values.quantity === '' || values.quantity === undefined ? null : Number(values.quantity),
      from_zone_id: values.from_zone_id ? String(values.from_zone_id) : null,
      to_zone_id: values.to_zone_id ? String(values.to_zone_id) : null,
      receiver_id: values.receiver_id ? String(values.receiver_id) : null,
      handover_date: String(values.handover_date || new Date().toISOString().slice(0, 10)),
      note: String(values.note ?? '').trim() || null,
    };
    if (modal?.id) {
      const { error } = await supabase.from('handovers').update(payload).eq('id', modal.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('handovers').insert(payload);
      if (error) throw error;
      // move asset to the destination zone
      if (payload.asset_id && payload.to_zone_id) {
        await supabase.from('assets').update({ zone_id: payload.to_zone_id }).eq('id', payload.asset_id);
      }
    }
    await load();
  };

  const handleDelete = async (h: HandoverRow) => {
    if (!window.confirm('Xóa biên bản bàn giao này?')) return;
    const { error } = await supabase.from('handovers').delete().eq('id', h.id);
    if (error) {
      window.alert('Không thể xóa: ' + error.message);
      return;
    }
    await load();
  };

  const zoneOptions = [{ value: '', label: '— Không chọn —' }, ...zones.map((z) => ({ value: z.id, label: z.name }))];
  const personOptions = [{ value: '', label: '— Không chọn —' }, ...persons.map((p) => ({ value: p.id, label: p.full_name }))];

  return (
    <div>
      <PageHeader title="Bàn giao" description="Bàn giao tài sản, vật tư giữa các khu vực / bộ phận" />
      <div className="flex justify-end mb-4">
        <AddButton label="Tạo bàn giao" onClick={() => setModal({})} />
      </div>
      <TableWrap loading={loading}>
        <thead>
          <tr>
            <Th>Ngày</Th>
            <Th>Tài sản / Vật tư</Th>
            <Th className="text-right">Số lượng</Th>
            <Th>Từ khu vực</Th>
            <Th>Đến khu vực</Th>
            <Th>Người nhận bàn giao</Th>
            <Th>Ghi chú</Th>
            <Th className="text-right">Thao tác</Th>
          </tr>
        </thead>
        <tbody>
          {handovers.length === 0 ? (
            <EmptyRow colSpan={8} label="Chưa có bàn giao nào." />
          ) : (
            handovers.map((h) => (
              <tr key={h.id} className="hover:bg-slate-50 transition">
                <Td>{h.handover_date}</Td>
                <Td className="font-medium text-slate-900 flex items-center gap-1">
                  <ArrowRightLeft size={14} className="text-amber-500" />
                  {h.assets?.name ?? h.categories?.name ?? '—'}
                </Td>
                <Td className="text-right">{h.quantity ?? '—'}</Td>
                <Td>{h.from_zone?.name ?? '—'}</Td>
                <Td>{h.to_zone?.name ?? '—'}</Td>
                <Td>{h.persons?.full_name ?? '—'}</Td>
                <Td className="max-w-[180px] truncate">{h.note ?? '—'}</Td>
                <Td>
                  <div className="flex items-center justify-end">
                    <DeleteButton onClick={() => handleDelete(h)} />
                  </div>
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </TableWrap>

      {modal && (
        <Modal
          title={modal.id ? 'Sửa bàn giao' : 'Tạo biên bản bàn giao'}
          fields={[
            {
              name: 'asset_id',
              label: 'Tài sản bàn giao',
              type: 'select',
              options: [{ value: '', label: '— Không chọn —' }, ...assets.map((a) => ({ value: a.id, label: a.name }))],
            },
            {
              name: 'category_id',
              label: 'Hoặc vật tư (nếu không phải tài sản)',
              type: 'select',
              options: [{ value: '', label: '— Không chọn —' }, ...categories.map((c) => ({ value: c.id, label: c.name }))],
            },
            { name: 'quantity', label: 'Số lượng (nếu là vật tư)', type: 'number' },
            { name: 'from_zone_id', label: 'Từ khu vực', type: 'select', options: zoneOptions },
            { name: 'to_zone_id', label: 'Đến khu vực', type: 'select', options: zoneOptions },
            { name: 'receiver_id', label: 'Người nhận bàn giao', type: 'select', options: personOptions },
            { name: 'handover_date', label: 'Ngày bàn giao', type: 'date' },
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
