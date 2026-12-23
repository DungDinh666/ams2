import { useEffect, useState, type ReactNode } from 'react';
import { X, Save, Loader2 } from 'lucide-react';

interface FieldDef {
  name: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'checkbox' | 'textarea';
  options?: { value: string; label: string }[];
  placeholder?: string;
  required?: boolean;
}

interface ModalProps {
  title: string;
  fields: FieldDef[];
  initial?: Record<string, unknown>;
  onClose: () => void;
  onSubmit: (values: Record<string, string | number | boolean>) => Promise<void>;
}

export default function Modal({ title, fields, initial = {}, onClose, onSubmit }: ModalProps) {
  const [values, setValues] = useState<Record<string, string | number | boolean>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const defaults: Record<string, string | number | boolean> = {};
    for (const f of fields) {
      const v = initial[f.name];
      if (v !== undefined && v !== null) {
        defaults[f.name] = v as string | number | boolean;
      } else if (f.type === 'checkbox') {
        defaults[f.name] = false;
      } else if (f.type === 'select' && f.options && f.options.length > 0) {
        defaults[f.name] = f.options[0].value;
      } else {
        defaults[f.name] = '';
      }
    }
    setValues(defaults);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    for (const f of fields) {
      if (f.required && !values[f.name] && values[f.name] !== 0 && values[f.name] !== false) {
        setError(`Vui lòng nhập ${f.label.toLowerCase()}`);
        return;
      }
      if (f.type === 'number' && values[f.name] !== '' && Number(values[f.name]) < 0) {
        setError(`${f.label} không được âm`);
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

  const inputCls =
    'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white rounded-t-2xl">
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition"
            aria-label="Đóng"
          >
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {fields.map((f) => (
            <div key={f.name}>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {f.label}
                {f.required && <span className="text-red-500"> *</span>}
              </label>
              {f.type === 'select' ? (
                <select
                  className={inputCls}
                  value={String(values[f.name] ?? '')}
                  onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
                  required={f.required}
                >
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : f.type === 'checkbox' ? (
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    checked={Boolean(values[f.name])}
                    onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.checked }))}
                  />
                  <span className="text-sm text-slate-600">{f.placeholder ?? 'Có'}</span>
                </label>
              ) : f.type === 'textarea' ? (
                <textarea
                  className={inputCls}
                  rows={2}
                  placeholder={f.placeholder}
                  value={String(values[f.name] ?? '')}
                  onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
                />
              ) : (
                <input
                  type={f.type}
                  className={inputCls}
                  placeholder={f.placeholder}
                  value={String(values[f.name] ?? '')}
                  onChange={(e) =>
                    setValues((v) => ({
                      ...v,
                      [f.name]: f.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value,
                    }))
                  }
                />
              )}
            </div>
          ))}
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>
          )}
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
              {saving ? 'Đang lưu...' : 'Lưu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
