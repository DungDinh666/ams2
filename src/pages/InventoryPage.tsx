import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Category, CategoryGroup, Asset, Zone } from '@/lib/types';
import PageHeader from '@/components/PageHeader';
import { EmptyRow, SearchInput, TableWrap, Td, Th } from '@/components/ui';
import { HardHat, AlertTriangle } from 'lucide-react';

export default function InventoryPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [groups, setGroups] = useState<CategoryGroup[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    const [cRes, gRes, aRes, zRes] = await Promise.all([
      supabase.from('categories').select('*').order('name'),
      supabase.from('category_groups').select('*').order('name'),
      supabase.from('assets').select('*'),
      supabase.from('zones').select('*').order('name'),
    ]);
    if (cRes.data) setCategories(cRes.data);
    if (gRes.data) setGroups(gRes.data);
    if (aRes.data) setAssets(aRes.data);
    if (zRes.data) setZones(zRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = categories.filter(
    (c) => c.name.toLowerCase().includes(search.toLowerCase()) || (c.code ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const assetsByZone = zones.map((z) => ({
    zone: z,
    count: assets.filter((a) => a.zone_id === z.id).length,
    value: assets.filter((a) => a.zone_id === z.id).reduce((s, a) => s + (a.value ?? 0), 0),
  }));
  const unassigned = assets.filter((a) => !a.zone_id);

  return (
    <div>
      <PageHeader title="Tồn kho" description="Bảng tổng hợp tồn kho vật tư và tài sản theo khu vực" />

      <h3 className="font-semibold text-slate-900 mb-3">Tồn kho vật tư</h3>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Tìm vật tư..." />
      </div>
      <div className="mb-8">
        <TableWrap loading={loading}>
          <thead>
            <tr>
              <Th>Nhóm</Th>
              <Th>Tên vật tư</Th>
              <Th>Mã</Th>
              <Th>Đơn vị</Th>
              <Th className="text-right">Tồn kho</Th>
              <Th>Loại</Th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <EmptyRow colSpan={6} label="Chưa có vật tư nào." />
            ) : (
              filtered.map((c) => {
                const grp = groups.find((g) => g.id === c.group_id);
                return (
                  <tr key={c.id} className="hover:bg-slate-50 transition">
                    <Td className="text-slate-500 text-xs">{grp?.name ?? 'Chưa phân nhóm'}</Td>
                    <Td className="font-medium text-slate-900">{c.name}</Td>
                    <Td>{c.code ?? '—'}</Td>
                    <Td>{c.unit}</Td>
                    <Td className={`text-right font-semibold ${c.stock <= c.min_stock ? 'text-red-600' : 'text-emerald-600'}`}>
                      {c.stock}
                    </Td>
                    <Td>
                      {c.is_protective_equipment ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 text-xs font-medium">
                          <HardHat size={12} /> Bảo hộ
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">Thường</span>
                      )}
                    </Td>
                  </tr>
                );
              })
            )}
          </tbody>
        </TableWrap>
      </div>

      <h3 className="font-semibold text-slate-900 mb-3">Tài sản theo khu vực</h3>
      <TableWrap loading={loading}>
        <thead>
          <tr>
            <Th>Khu vực</Th>
            <Th className="text-right">Số tài sản</Th>
            <Th className="text-right">Tổng giá trị (VNĐ)</Th>
          </tr>
        </thead>
        <tbody>
          {assetsByZone.length === 0 && unassigned.length === 0 ? (
            <EmptyRow colSpan={3} label="Chưa có tài sản nào." />
          ) : (
            <>
              {assetsByZone.map(({ zone, count, value }) => (
                <tr key={zone.id} className="hover:bg-slate-50 transition">
                  <Td className="font-medium text-slate-900">{zone.name}</Td>
                  <Td className="text-right">{count}</Td>
                  <Td className="text-right">{new Intl.NumberFormat('vi-VN').format(value)}</Td>
                </tr>
              ))}
              {unassigned.length > 0 && (
                <tr className="hover:bg-slate-50 transition">
                  <Td className="font-medium text-slate-900 flex items-center gap-1">
                    <AlertTriangle size={14} className="text-amber-500" />
                    Chưa phân khu vực
                  </Td>
                  <Td className="text-right">{unassigned.length}</Td>
                  <Td className="text-right">
                    {new Intl.NumberFormat('vi-VN').format(unassigned.reduce((s, a) => s + (a.value ?? 0), 0))}
                  </Td>
                </tr>
              )}
            </>
          )}
        </tbody>
      </TableWrap>
    </div>
  );
}
