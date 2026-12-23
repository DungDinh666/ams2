import { useEffect, useState } from 'react';
import type { Category, Person } from '@/lib/types';

type FormValues = Record<string, string | number | boolean | null | undefined>;

interface TransactionModalProps {
  type: 'issue' | 'return';
  categories: Category[];
  persons: Person[];
  initial?: FormValues;
  onClose: () => void;
  onSubmit: (values: FormValues) => Promise<void>;
}

export default function TransactionModal({ type, categories, persons, initial = {}, onClose, onSubmit }: TransactionModalProps) {
  const [values, setValues] = useState<FormValues>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setValues({
      category_id: initial.category_id ?? '',
      person_id: initial.person_id ?? '',
      issuer_id: initial.issuer_id ?? '',
      quantity: initial.quantity ?? '',
      transaction_date: initial.transaction_date ?? new Date().toISOString().slice(0, 10),
      reason: initial.reason ?? '',
      note: initial.note ?? '',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const inputCls =
    'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition';

  const categoryOptions = categories.map((c) => ({ value: c.id, label: `${c.name} (tồn: ${c.stock} ${c.unit})` }));
  const personOptions = persons.map((p) => ({
    value: p.id,
    label: p.full_name + (p.department ? ` (${p.department})` : ''),
  }));
  const issuerOptions = [
    { value: '', label: '— Chọn người cấp phát —' },
    ...persons.filter((p) => p.role !== 'receiver').map((p) => ({ value: p.id, label: p.full_name })),
  ];

  const personLabel = type === 'issue' ? 'Người nhận' : 'Người trả';
  const issuerLabel = type === 'issue' ? 'Người cấp phát' : 'Người nhận lại (thủ kho)';
  const reasonLabel = type === 'issue' ? 'Lý do cấp phát' : 'Lý do trả';
  const dateLabel = type === 'issue' ? 'Ngày cấp phát' : 'Ngày trả';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!values.category_id || !values.person_id) {
      setError('Vui lòng chọn vật tư và người ' + (type === 'issue' ? 'nhận' : 'trả'));
      return;
    }
    const qty = Number(values.quantity);
    if (!qty || qty <= 0) {
      setError('Số lượng phải lớn hơn 0');
      return;
    }
    if (type === 'issue') {
      const cat = categories.find((c) => c.id === values.category_id);
      if (cat && qty > cat.stock) {
        setError(`Số lượng cấp phát (${qty}) vượt quá tồn kho (${cat.stock} ${cat.unit})`);
        return;
      }
    }
    setSaving(true);
    try {
      await onSubmit(values);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra, vui lòng thử lại');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900">
            {type === 'issue' ? 'Tạo phiếu xuất — cấp phát vật tư' : 'Tạo phiếu thu hồi — nhận trả lại vật tư'}
          </h3>
        </div>
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Vật tư <span className="text-red-500">*</span>
            </label>
            <select
              className={inputCls}
              value={String(values.category_id ?? '')}
              onChange={(e) => setValues((v) => ({ ...v, category_id: e.target.value }))}
            >
              <option value="">— Chọn vật tư —</option>
              {categoryOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {personLabel} <span className="text-red-500">*</span>
            </label>
            <select
              className={inputCls}
              value={String(values.person_id ?? '')}
              onChange={(e) => setValues((v) => ({ ...v, person_id: e.target.value }))}
            >
              <option value="">— Chọn —</option>
              {personOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{issuerLabel}</label>
            <select
              className={inputCls}
              value={String(values.issuer_id ?? '')}
              onChange={(e) => setValues((v) => ({ ...v, issuer_id: e.target.value }))}
            >
              {issuerOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Số lượng <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                className={inputCls}
                value={String(values.quantity ?? '')}
                onChange={(e) => setValues((v) => ({ ...v, quantity: e.target.value === '' ? '' : Number(e.target.value) }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{dateLabel}</label>
              <input
                type="date"
                className={inputCls}
                value={String(values.transaction_date ?? '')}
                onChange={(e) => setValues((v) => ({ ...v, transaction_date: e.target.value }))}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{reasonLabel}</label>
            <input
              type="text"
              className={inputCls}
              placeholder={type === 'issue' ? 'VD: Cấp phát định kỳ quý 1' : 'VD: Nghỉ việc, trả lại đồ bảo hộ'}
              value={String(values.reason ?? '')}
              onChange={(e) => setValues((v) => ({ ...v, reason: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Ghi chú</label>
            <textarea
              className={inputCls}
              rows={2}
              value={String(values.note ?? '')}
              onChange={(e) => setValues((v) => ({ ...v, note: e.target.value }))}
            />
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
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition"
            >
              {saving ? 'Đang lưu...' : 'Lưu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
