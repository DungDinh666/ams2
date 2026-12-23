import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Category, Transaction, StockIn, Supplier, Asset, Zone } from '@/lib/types';
import PageHeader from '@/components/PageHeader';
import { TableWrap, Td, Th, EmptyRow } from '@/components/ui';
import { Download } from 'lucide-react';

type TxRow = Transaction & {
  categories: { name: string; unit: string } | null;
  persons: { full_name: string } | null;
  issuer: { full_name: string } | null;
};

type StockInRow = StockIn & {
  categories: { name: string; unit: string } | null;
  suppliers: { name: string } | null;
};

export default function ReportsPage() {
  const [transactions, setTransactions] = useState<TxRow[]>([]);
  const [stockIns, setStockIns] = useState<StockInRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));

  const load = useCallback(async () => {
    const [txRes, siRes, cRes, sRes, aRes, zRes] = await Promise.all([
      supabase
        .from('transactions')
        .select('*, categories(name, unit), persons:persons!transactions_person_id_fkey(full_name), issuer:persons!transactions_issuer_id_fkey(full_name)')
        .order('transaction_date', { ascending: false }),
      supabase.from('stock_in').select('*, categories(name, unit), suppliers(name)').order('in_date', { ascending: false }),
      supabase.from('categories').select('*').order('name'),
      supabase.from('suppliers').select('*').order('name'),
      supabase.from('assets').select('*'),
      supabase.from('zones').select('*').order('name'),
    ]);
    if (txRes.data) setTransactions(txRes.data as unknown as TxRow[]);
    if (siRes.data) setStockIns(siRes.data as unknown as StockInRow[]);
    if (cRes.data) setCategories(cRes.data);
    if (sRes.data) setSuppliers(sRes.data);
    if (aRes.data) setAssets(aRes.data);
    if (zRes.data) setZones(zRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const monthTx = transactions.filter((t) => t.transaction_date.startsWith(month));
  const monthIn = stockIns.filter((s) => s.in_date.startsWith(month));

  const issueValue = monthTx
    .filter((t) => t.type === 'issue')
    .reduce((s, t) => s + t.quantity, 0);
  const returnValue = monthTx.filter((t) => t.type === 'return').reduce((s, t) => s + t.quantity, 0);
  const importValue = monthIn.reduce((s, r) => s + r.quantity * (r.unit_price ?? 0), 0);
  const assetValue = assets.reduce((s, a) => s + (a.value ?? 0), 0);

  const perItem = categories.map((c) => {
    const issued = monthTx.filter((t) => t.type === 'issue' && t.category_id === c.id).reduce((s, t) => s + t.quantity, 0);
    const returned = monthTx.filter((t) => t.type === 'return' && t.category_id === c.id).reduce((s, t) => s + t.quantity, 0);
    const imported = monthIn.filter((s) => s.category_id === c.id).reduce((acc, r) => acc + r.quantity, 0);
    return { cat: c, issued, returned, imported };
  });

  const exportCsv = () => {
    const header = 'Tên vật tư,Đơn vị,Đã nhập trong tháng,Đã cấp phát trong tháng,Đã thu hồi trong tháng,Tồn kho hiện tại\n';
    const rows = perItem
      .map(
        (r) =>
          `"${r.cat.name}",${r.cat.unit},${r.imported},${r.issued},${r.returned},${r.cat.stock}`
      )
      .join('\n');
    const csv = '\uFEFF' + header + rows;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bao-cao-kho-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fmt = (n: number) => new Intl.NumberFormat('vi-VN').format(n);

  return (
    <div>
      <PageHeader title="Báo cáo" description="Thống kê nhập - xuất - tồn theo tháng" />

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <label className="text-sm text-slate-700 flex items-center gap-2">
          Tháng báo cáo:
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </label>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition shadow-sm"
        >
          <Download size={16} />
          Xuất CSV
        </button>
      </div>

      {loading ? (
        <div className="text-slate-500 py-16 text-center">Đang tải dữ liệu...</div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Số lượng cấp phát (tháng)', value: fmt(issueValue) },
              { label: 'Số lượng thu hồi (tháng)', value: fmt(returnValue) },
              { label: 'Giá trị nhập hàng (tháng)', value: fmt(importValue) + ' đ' },
              { label: 'Tổng giá trị tài sản', value: fmt(assetValue) + ' đ' },
              { label: 'Số nhà cung cấp', value: String(suppliers.length) },
            ].map((c) => (
              <div key={c.label} className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                <div className="text-xl font-bold text-slate-900">{c.value}</div>
                <div className="text-xs text-slate-500 mt-1">{c.label}</div>
              </div>
            ))}
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 mb-3">Chi tiết theo vật tư (tháng {month})</h3>
            <TableWrap loading={loading}>
              <thead>
                <tr>
                  <Th>Vật tư</Th>
                  <Th>Đơn vị</Th>
                  <Th className="text-right">Nhập trong tháng</Th>
                  <Th className="text-right">Cấp phát trong tháng</Th>
                  <Th className="text-right">Thu hồi trong tháng</Th>
                  <Th className="text-right">Tồn kho hiện tại</Th>
                </tr>
              </thead>
              <tbody>
                {perItem.length === 0 ? (
                  <EmptyRow colSpan={6} label="Chưa có vật tư nào." />
                ) : (
                  perItem.map((r) => (
                    <tr key={r.cat.id} className="hover:bg-slate-50 transition">
                      <Td className="font-medium text-slate-900">{r.cat.name}</Td>
                      <Td>{r.cat.unit}</Td>
                      <Td className="text-right">{r.imported}</Td>
                      <Td className="text-right">{r.issued}</Td>
                      <Td className="text-right">{r.returned}</Td>
                      <Td className={`text-right font-semibold ${r.cat.stock <= r.cat.min_stock ? 'text-red-600' : 'text-emerald-600'}`}>
                        {r.cat.stock}
                      </Td>
                    </tr>
                  ))
                )}
              </tbody>
            </TableWrap>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 mb-3">Tài sản theo khu vực</h3>
            <TableWrap loading={loading}>
              <thead>
                <tr>
                  <Th>Khu vực</Th>
                  <Th className="text-right">Số tài sản</Th>
                  <Th className="text-right">Giá trị (VNĐ)</Th>
                </tr>
              </thead>
              <tbody>
                {zones.length === 0 ? (
                  <EmptyRow colSpan={3} label="Chưa có khu vực nào." />
                ) : (
                  zones.map((z) => {
                    const za = assets.filter((a) => a.zone_id === z.id);
                    return (
                      <tr key={z.id} className="hover:bg-slate-50 transition">
                        <Td className="font-medium text-slate-900">{z.name}</Td>
                        <Td className="text-right">{za.length}</Td>
                        <Td className="text-right">{fmt(za.reduce((s, a) => s + (a.value ?? 0), 0))}</Td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </TableWrap>
          </div>
        </div>
      )}
    </div>
  );
}
