import { useState } from 'react';
import { X, Save, Plus, Trash2, Loader2, Upload, Paperclip } from 'lucide-react';
import type { Category, Person, IssueVoucherItem, DeliveryStatus } from '@/lib/types';

export interface VoucherDraft {
  code: string;
  voucher_date: string;
  person_id: string;
  employee_code: string;
  full_name: string;
  department: string;
  position: string;
  requested_by: string;
  approved_by: string;
  warehouse_keeper: string;
  deliverer: string;
  receiver_name: string;
  receiver_confirmed: boolean;
  delivery_status: DeliveryStatus;
  note: string;
  attachment_url: string | null;
  attachment_name: string | null;
  items: IssueVoucherItem[];
}

interface Props {
  categories: Category[];
  persons: Person[];
  nextCode: string;
  initial?: VoucherDraft;
  onClose: () => void;
  onSubmit: (draft: VoucherDraft, file: File | null) => Promise<void>;
}

export default function IssueVoucherForm({ categories, persons, nextCode, initial, onClose, onSubmit }: Props) {
  const [values, setValues] = useState<VoucherDraft>(
    initial ?? {
      code: nextCode,
      voucher_date: new Date().toISOString().slice(0, 10),
      person_id: '',
      employee_code: '',
      full_name: '',
      department: '',
      position: '',
      requested_by: '',
      approved_by: '',
      warehouse_keeper: '',
      deliverer: '',
      receiver_name: '',
      receiver_confirmed: false,
      delivery_status: 'pending',
      note: '',
      attachment_url: null,
      attachment_name: null,
      items: [],
    }
  );
  const [pickCat, setPickCat] = useState('');
  const [pickQty, setPickQty] = useState<number>(1);
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: keyof VoucherDraft, v: string | boolean) => setValues((prev) => ({ ...prev, [k]: v }));

  const pickPerson = (id: string) => {
    const p = persons.find((x) => x.id === id);
    if (p) {
      setValues((prev) => ({
        ...prev,
        person_id: p.id,
        employee_code: p.employee_code ?? '',
        full_name: p.full_name,
        department: p.department ?? '',
        position: p.position ?? '',
      }));
    }
  };

  const addItem = () => {
    if (!pickCat || pickQty <= 0) return;
    const cat = categories.find((c) => c.id === pickCat);
    setValues((prev) => ({
      ...prev,
      items: [
        ...prev.items.filter((i) => i.category_id !== pickCat),
        { id: `tmp-${pickCat}`, voucher_id: '', category_id: pickCat, quantity: pickQty, unit: cat?.unit ?? '' },
      ],
    }));
    setPickCat('');
    setPickQty(1);
  };

  const inputCls =
    'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition';
  const labelCls = 'block text-sm font-medium text-slate-700 mb-1';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!values.code.trim()) return void setError('Vui lòng nhập mã phiếu');
    if (!values.full_name.trim()) return void setError('Vui lòng nhập họ tên người nhận');
    if (values.items.length === 0) return void setError('Phiếu cần ít nhất 1 dòng vật tư');
    setSaving(true);
    try {
      await onSubmit(values, file);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra, vui lòng thử lại');
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white rounded-t-2xl z-10">
          <h3 className="text-lg font-semibold text-slate-900">
            {initial ? 'Sửa phiếu cấp phát' : 'Tạo phiếu cấp phát'}
          </h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500" aria-label="Đóng">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-6">
          {/* Mã phiếu + ngày */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>
                Mã phiếu <span className="text-red-500">*</span>
              </label>
              <input className={inputCls} value={values.code} onChange={(e) => set('code', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Ngày cấp phát</label>
              <input type="date" className={inputCls} value={values.voucher_date} onChange={(e) => set('voucher_date', e.target.value)} />
            </div>
          </div>

          {/* Nhân viên */}
          <fieldset className="border border-slate-200 rounded-xl p-4">
            <legend className="text-sm font-semibold text-slate-700 px-2">Thông tin nhân viên nhận</legend>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Chọn từ danh sách nhân viên</label>
                <select className={inputCls} value={values.person_id} onChange={(e) => pickPerson(e.target.value)}>
                  <option value="">— Nhập tay hoặc chọn —</option>
                  {persons.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.employee_code ? `${p.employee_code} — ` : ''}{p.full_name} ({p.department ?? '—'})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Mã nhân viên</label>
                <input className={inputCls} value={values.employee_code} onChange={(e) => set('employee_code', e.target.value)} placeholder="VD: NV-001" />
              </div>
              <div>
                <label className={labelCls}>
                  Họ tên <span className="text-red-500">*</span>
                </label>
                <input className={inputCls} value={values.full_name} onChange={(e) => set('full_name', e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>Phòng ban</label>
                <input className={inputCls} value={values.department} onChange={(e) => set('department', e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>Chức vụ</label>
                <input className={inputCls} value={values.position} onChange={(e) => set('position', e.target.value)} placeholder="VD: Nhân viên / Trưởng phòng" />
              </div>
            </div>
          </fieldset>

          {/* Danh sách vật tư */}
          <fieldset className="border border-slate-200 rounded-xl p-4">
            <legend className="text-sm font-semibold text-slate-700 px-2">Danh sách vật tư cấp phát</legend>
            <div className="grid grid-cols-12 gap-2 items-end">
              <div className="col-span-7">
                <label className={labelCls}>Vật tư</label>
                <select className={inputCls} value={pickCat} onChange={(e) => setPickCat(e.target.value)}>
                  <option value="">— Chọn vật tư —</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (tồn: {c.stock} {c.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-3">
                <label className={labelCls}>Số lượng</label>
                <input type="number" min={1} className={inputCls} value={pickQty} onChange={(e) => setPickQty(Number(e.target.value))} />
              </div>
              <div className="col-span-2">
                <button
                  type="button"
                  onClick={addItem}
                  className="w-full px-3 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition flex items-center justify-center"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
            {values.items.length > 0 && (
              <ul className="mt-3 divide-y divide-slate-100">
                {values.items.map((i) => {
                  const cat = categories.find((c) => c.id === i.category_id);
                  return (
                    <li key={i.category_id} className="py-2 flex items-center justify-between text-sm">
                      <span className="text-slate-700">
                        {cat?.name} — <b>{i.quantity}</b> {i.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() => setValues((prev) => ({ ...prev, items: prev.items.filter((x) => x.category_id !== i.category_id) }))}
                        className="p-1 text-slate-400 hover:text-red-600 transition"
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </fieldset>

          {/* Các vai trò ký duyệt */}
          <fieldset className="border border-slate-200 rounded-xl p-4">
            <legend className="text-sm font-semibold text-slate-700 px-2">Người liên quan</legend>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Người đề nghị</label>
                <input className={inputCls} value={values.requested_by} onChange={(e) => set('requested_by', e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>Người phê duyệt</label>
                <input className={inputCls} value={values.approved_by} onChange={(e) => set('approved_by', e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>Người xuất kho</label>
                <input className={inputCls} value={values.warehouse_keeper} onChange={(e) => set('warehouse_keeper', e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>Người giao</label>
                <input className={inputCls} value={values.deliverer} onChange={(e) => set('deliverer', e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>Người nhận</label>
                <input className={inputCls} value={values.receiver_name} onChange={(e) => set('receiver_name', e.target.value)} placeholder="Mặc định trùng người nhận" />
              </div>
              <div>
                <label className={labelCls}>Tình trạng giao nhận</label>
                <select className={inputCls} value={values.delivery_status} onChange={(e) => set('delivery_status', e.target.value as DeliveryStatus)}>
                  <option value="pending">Chờ giao</option>
                  <option value="delivering">Đang giao</option>
                  <option value="delivered">Đã giao</option>
                  <option value="received">Đã nhận hàng</option>
                  <option value="cancelled">Đã hủy</option>
                </select>
              </div>
              <label className="flex items-center gap-2 cursor-pointer sm:col-span-2">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  checked={values.receiver_confirmed}
                  onChange={(e) => set('receiver_confirmed', e.target.checked)}
                />
                <span className="text-sm text-slate-600">Người nhận đã xác nhận nhận hàng</span>
              </label>
            </div>
          </fieldset>

          {/* Ghi chú + đính kèm */}
          <div>
            <label className={labelCls}>Ghi chú</label>
            <textarea className={inputCls} rows={2} value={values.note} onChange={(e) => set('note', e.target.value)} />
          </div>

          <div>
            <label className={labelCls}>File biên bản đính kèm (PDF, ảnh...)</label>
            {values.attachment_name && !file && (
              <div className="flex items-center gap-2 text-sm text-slate-600 mb-2">
                <Paperclip size={14} />
                {values.attachment_name}
              </div>
            )}
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 text-sm cursor-pointer hover:bg-slate-50 transition">
                <Upload size={14} />
                {file ? file.name : 'Chọn file'}
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </label>
              {file && (
                <button type="button" onClick={() => setFile(null)} className="text-sm text-red-600 hover:underline">
                  Bỏ chọn
                </button>
              )}
            </div>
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
              className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition flex items-center gap-2"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              {saving ? 'Đang lưu...' : 'Lưu phiếu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
