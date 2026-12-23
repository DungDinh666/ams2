import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import type { Category, CategoryGroup } from '@/lib/types';
import PageHeader from '@/components/PageHeader';
import Modal from '@/components/Modal';
import { AddButton, DeleteButton, EditButton, EmptyRow, SearchInput, TableWrap, Td, Th } from '@/components/ui';
import {
  HardHat,
  PackagePlus,
  Upload,
  FolderPlus,
  Folder,
  ChevronDown,
  ChevronRight,
  Loader2,
} from 'lucide-react';

type FormValues = Record<string, string | number | boolean | null | undefined>;

type RowValues = Record<string, string | number | boolean | null | undefined>;

interface CsvRow {
  name: string;
  code: string | null;
  group_id: string | null;
  unit: string;
  stock: number;
  min_stock: number;
  is_protective_equipment: boolean;
}

export default function CategoriesPage() {
  const { isAdmin } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [groups, setGroups] = useState<CategoryGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [modal, setModal] = useState<{ mode: 'add' | 'edit' | 'stock'; initial?: FormValues; id?: string } | null>(null);
  const [groupModal, setGroupModal] = useState<{ mode: 'add' | 'edit'; initial?: FormValues; id?: string } | null>(null);
  const [importModal, setImportModal] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [expandedUncategorized, setExpandedUncategorized] = useState(true);
  const csvInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const [catRes, grpRes] = await Promise.all([
      supabase.from('categories').select('*').order('name'),
      supabase.from('category_groups').select('*').order('name'),
    ]);
    if (catRes.error) console.error(catRes.error);
    else if (catRes.data) setCategories(catRes.data);
    if (grpRes.error) console.error(grpRes.error);
    else if (grpRes.data) setGroups(grpRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (values: RowValues) => {
    if (!modal) return;
    if (modal.mode === 'stock') {
      const { error } = await supabase.from('categories').update({ stock: Number(values.stock) }).eq('id', modal.id!);
      if (error) throw error;
    } else {
      const payload = {
        name: String(values.name ?? '').trim(),
        code: String(values.code ?? '').trim() || null,
        group_id: values.group_id ? String(values.group_id) : null,
        unit: String(values.unit ?? '').trim() || 'Cái',
        stock: Number(values.stock ?? 0),
        min_stock: Number(values.min_stock ?? 0),
        is_protective_equipment: Boolean(values.is_protective_equipment),
      };
      if (modal.mode === 'add') {
        const { error } = await supabase.from('categories').insert(payload);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('categories').update(payload).eq('id', modal.id!);
        if (error) throw error;
      }
    }
    await load();
  };

  const handleGroupSubmit = async (values: RowValues) => {
    const payload = {
      name: String(values.name ?? '').trim(),
      note: String(values.note ?? '').trim() || null,
    };
    if (groupModal?.mode === 'add') {
      const { error } = await supabase.from('category_groups').insert(payload);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('category_groups').update(payload).eq('id', groupModal!.id!);
      if (error) throw error;
    }
    await load();
  };

  const handleDeleteGroup = async (g: CategoryGroup) => {
    const count = categories.filter((c) => c.group_id === g.id).length;
    if (
      !window.confirm(
        `Xóa nhóm "${g.name}"?${count > 0 ? ` ${count} vật tư trong nhóm sẽ chuyển thành "Chưa phân nhóm" (không bị xóa).` : ''}`
      )
    )
      return;
    const { error } = await supabase.from('category_groups').delete().eq('id', g.id);
    if (error) {
      window.alert('Không thể xóa: ' + error.message);
      return;
    }
    await load();
  };

  const handleDelete = async (c: Category) => {
    if (!window.confirm(`Xóa vật tư "${c.name}"? Lịch sử cấp phát liên quan cũng sẽ bị xóa.`)) return;
    const { error } = await supabase.from('categories').delete().eq('id', c.id);
    if (error) {
      window.alert('Không thể xóa: ' + error.message);
      return;
    }
    await load();
  };

  const matchesSearch = useCallback(
    (c: Category) =>
      c.name.toLowerCase().includes(search.toLowerCase()) || (c.code ?? '').toLowerCase().includes(search.toLowerCase()),
    [search]
  );

  const groupOptions = [
    { value: '', label: '— Chưa phân nhóm —' },
    ...groups.map((g) => ({ value: g.id, label: g.name })),
  ];

  const itemFields = [
    { name: 'name', label: 'Tên vật tư', type: 'text' as const, required: true, placeholder: 'VD: Mũ bảo hộ' },
    { name: 'code', label: 'Mã vật tư', type: 'text' as const, placeholder: 'VD: BHH-001' },
    { name: 'group_id', label: 'Nhóm vật tư', type: 'select' as const, options: groupOptions },
    { name: 'unit', label: 'Đơn vị tính', type: 'text' as const, placeholder: 'Cái / Đôi / Bộ...' },
    { name: 'stock', label: 'Số lượng tồn kho', type: 'number' as const },
    { name: 'min_stock', label: 'Tồn kho tối thiểu (cảnh báo)', type: 'number' as const },
    {
      name: 'is_protective_equipment',
      label: 'Đồ bảo hộ lao động',
      type: 'checkbox' as const,
      placeholder: 'Đánh dấu nếu là đồ bảo hộ cấp phát hành chính',
    },
  ];

  // ----- CSV import -----
  const parseCsvLine = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if ((ch === ',' || ch === ';') && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const handleCsvFile = async (file: File) => {
    const text = await file.text();
    // detect BOM
    const clean = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
    const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      window.alert('File CSV trống hoặc chỉ có tiêu đề. Cần ít nhất 1 dòng dữ liệu.');
      return;
    }
    const header = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
    const idx = (names: string[]) => header.findIndex((h) => names.some((n) => h.includes(n)));
    const colName = idx(['tên', 'ten', 'name']);
    const colCode = idx(['mã', 'ma ', 'code']);
    const colGroup = idx(['nhóm', 'nhom', 'group']);
    const colUnit = idx(['đơn vị', 'don vi', 'unit']);
    const colStock = idx(['tồn', 'ton', 'stock']);
    const colMin = idx(['tối thiểu', 'toithieu', 'min']);
    const colProtect = idx(['bảo hộ', 'baoh o', 'protect', 'bảo hộ']);

    if (colName === -1) {
      window.alert(
        'Không tìm thấy cột "Tên vật tư" trong file. File cần có dòng tiêu đề, ví dụ:\nTên vật tư, Mã, Nhóm, Đơn vị, Tồn kho, Tồn tối thiểu, Đồ bảo hộ'
      );
      return;
    }

    const groupNameToId = new Map(groups.map((g) => [g.name.toLowerCase(), g.id]));
    const rows: CsvRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cells = parseCsvLine(lines[i]);
      const name = (cells[colName] ?? '').trim();
      if (!name) continue;
      let groupId: string | null = null;
      if (colGroup !== -1) {
        const gName = (cells[colGroup] ?? '').trim().toLowerCase();
        if (gName) {
          if (!groupNameToId.has(gName)) {
            const { data: newGroup, error } = await supabase
              .from('category_groups')
              .insert({ name: (cells[colGroup] ?? '').trim() })
              .select('id')
              .maybeSingle();
            if (!error && newGroup) {
              groupNameToId.set(gName, newGroup.id);
              setGroups((prev) => [...prev, { id: newGroup.id, name: (cells[colGroup] ?? '').trim(), note: null, created_at: '' }]);
            }
          }
          groupId = groupNameToId.get(gName) ?? null;
        }
      }
      const protectRaw = colProtect !== -1 ? (cells[colProtect] ?? '').trim().toLowerCase() : '';
      rows.push({
        name,
        code: colCode !== -1 ? (cells[colCode] ?? '').trim() || null : null,
        group_id: groupId,
        unit: colUnit !== -1 ? (cells[colUnit] ?? '').trim() || 'Cái' : 'Cái',
        stock: colStock !== -1 && cells[colStock] ? Number(cells[colStock]) || 0 : 0,
        min_stock: colMin !== -1 && cells[colMin] ? Number(cells[colMin]) || 0 : 0,
        is_protective_equipment: ['x', 'true', '1', 'có', 'co', 'yes'].includes(protectRaw),
      });
    }

    if (rows.length === 0) {
      window.alert('Không đọc được dòng dữ liệu hợp lệ nào từ file.');
      return;
    }

    const { error: insertError } = await supabase.from('categories').insert(rows);
    if (insertError) {
      window.alert('Nhập hàng loạt thất bại: ' + insertError.message);
      return;
    }
    await load();
    setImportModal(false);
    window.alert(`Đã nhập thành công ${rows.length} vật tư từ file.`);
  };

  const downloadTemplate = () => {
    const csv = '\uFEFFTên vật tư,Mã,Nhóm,Đơn vị,Tồn kho,Tồn tối thiểu,Đồ bảo hộ\nMũ bảo hộ trắng,BHH-001,Đồ bảo hộ lao động,Cái,50,10,x\nGiấy A4,VP-002,Văn phòng phẩm,Ram,20,5,\n';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mau-nhap-vat-tu.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // ----- grouping for display -----
  const visibleCategories = categories.filter((c) => matchesSearch(c) && (groupFilter === 'all' || (groupFilter === 'none' ? !c.group_id : c.group_id === groupFilter)));
  const uncategorized = visibleCategories.filter((c) => !c.group_id);
  const grouped = groups
    .map((g) => ({ group: g, items: visibleCategories.filter((c) => c.group_id === g.id) }))
    .filter(({ group: g, items }) => items.length > 0 || groupFilter === 'all' || groupFilter === g.id);

  const renderRow = (c: Category) => (
    <tr key={c.id} className="hover:bg-slate-50 transition">
      <Td className="font-medium text-slate-900 pl-10">{c.name}</Td>
      <Td>{c.code ?? '—'}</Td>
      <Td>{c.unit}</Td>
      <Td className={`text-right font-semibold ${c.stock <= c.min_stock ? 'text-red-600' : 'text-emerald-600'}`}>{c.stock}</Td>
      <Td className="text-right">{c.min_stock}</Td>
      <Td>
        {c.is_protective_equipment ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 text-xs font-medium">
            <HardHat size={12} /> Bảo hộ
          </span>
        ) : (
          <span className="text-slate-400 text-xs">Hàng thông thường</span>
        )}
      </Td>
      <Td>
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            title="Nhập thêm tồn kho"
            onClick={() => setModal({ mode: 'stock', id: c.id, initial: { stock: c.stock } })}
            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition"
          >
            <PackagePlus size={16} />
          </button>
          <EditButton onClick={() => setModal({ mode: 'edit', id: c.id, initial: { ...c } })} />
          <DeleteButton onClick={() => handleDelete(c)} />
        </div>
      </Td>
    </tr>
  );

  const renderGroupHeaderRow = (name: string, count: number, isOpen: boolean, onToggle: () => void, onDelete?: () => void) => (
    <tr key={`group-${name}`} className="bg-slate-50/80">
      <td colSpan={7} className="px-4 py-2.5 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <button type="button" onClick={onToggle} className="flex items-center gap-2 text-slate-800 hover:text-blue-700 transition">
            {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            <Folder size={16} className="text-amber-500" />
            <span className="font-semibold text-sm">{name}</span>
          </button>
          <span className="text-xs text-slate-400">({count} vật tư)</span>
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="ml-auto text-xs text-slate-400 hover:text-red-600 transition"
              title="Xóa nhóm"
            >
              Xóa nhóm
            </button>
          )}
        </div>
      </td>
    </tr>
  );

  return (
    <div>
      <PageHeader title="Danh mục vật tư" description="Chia theo nhóm: đồ bảo hộ, văn phòng phẩm, vật tư kỹ thuật..." />

      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Tìm theo tên hoặc mã..." />
          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          >
            <option value="all">Tất cả nhóm</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
            <option value="none">Chưa phân nhóm</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setImportModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-700 text-white text-sm font-medium hover:bg-slate-800 active:scale-95 transition shadow-sm"
            >
              <Upload size={16} />
              Nhập từ file CSV
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setGroupModal({ mode: 'add' })}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 active:scale-95 transition shadow-sm"
            >
              <FolderPlus size={16} />
              Thêm nhóm
            </button>
          )}
          <AddButton label="Thêm vật tư" onClick={() => setModal({ mode: 'add' })} />
        </div>
      </div>

      <TableWrap loading={loading}>
        <thead>
          <tr>
            <Th>Tên vật tư</Th>
            <Th>Mã</Th>
            <Th>Đơn vị</Th>
            <Th className="text-right">Tồn kho</Th>
            <Th className="text-right">Tồn tối thiểu</Th>
            <Th>Loại</Th>
            <Th className="text-right">Thao tác</Th>
          </tr>
        </thead>
        <tbody>
          {visibleCategories.length === 0 ? (
            <EmptyRow colSpan={7} label="Chưa có vật tư nào. Nhấn 'Thêm vật tư' hoặc 'Nhập từ file CSV' để bắt đầu." />
          ) : (
            <>
              {grouped.map(({ group: g, items }) => {
                const isOpen = !collapsed[g.id];
                return (
                  <>
                    {renderGroupHeaderRow(g.name, items.length, isOpen, () =>
                      setCollapsed((prev) => ({ ...prev, [g.id]: !prev[g.id] })), () => handleDeleteGroup(g))
                    }
                    {isOpen && items.map(renderRow)}
                  </>
                );
              })}
              {isAdmin && uncategorized.length > 0 && (
                <>
                  {renderGroupHeaderRow(
                    'Chưa phân nhóm',
                    uncategorized.length,
                    expandedUncategorized,
                    () => setExpandedUncategorized((v) => !v)
                  )}
                  {expandedUncategorized && uncategorized.map(renderRow)}
                </>
              )}
              {!isAdmin && uncategorized.map(renderRow)}
            </>
          )}
        </tbody>
      </TableWrap>

      {modal && (
        <Modal
          title={modal.mode === 'add' ? 'Thêm vật tư' : modal.mode === 'edit' ? 'Sửa vật tư' : 'Cập nhật tồn kho'}
          fields={modal.mode === 'stock' ? [{ name: 'stock', label: 'Số lượng tồn kho mới', type: 'number' as const, required: true }] : itemFields}
          initial={modal.initial}
          onClose={() => setModal(null)}
          onSubmit={handleSubmit}
        />
      )}

      {groupModal && (
        <Modal
          title={groupModal.mode === 'add' ? 'Thêm nhóm vật tư' : 'Sửa nhóm vật tư'}
          fields={[
            { name: 'name', label: 'Tên nhóm', type: 'text', required: true, placeholder: 'VD: Đồ bảo hộ lao động' },
            { name: 'note', label: 'Ghi chú', type: 'textarea' },
          ]}
          initial={groupModal.initial}
          onClose={() => setGroupModal(null)}
          onSubmit={handleGroupSubmit}
        />
      )}

      {importModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Nhập vật tư từ file CSV</h3>
            <p className="text-sm text-slate-500 mb-4">
              File cần có dòng tiêu đề với các cột: <b>Tên vật tư, Mã, Nhóm, Đơn vị, Tồn kho, Tồn tối thiểu, Đồ bảo hộ</b>.
              Cột "Nhóm" nếu chưa tồn tại sẽ được tạo tự động. Cột "Đồ bảo hộ" đi <b>x</b> nếu là đồ bảo hộ.
            </p>
            <button
              type="button"
              onClick={downloadTemplate}
              className="text-sm text-blue-600 hover:underline mb-4 inline-flex items-center gap-1"
            >
              <Upload size={14} />
              Tải file mẫu
            </button>
            <div
              onClick={() => csvInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleCsvFile(f);
              }}
              className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/50 transition"
            >
              <Upload size={28} className="mx-auto text-slate-400 mb-2" />
              <p className="text-sm text-slate-600">Nhấn để chọn file hoặc kéo thả file .csv vào đây</p>
            </div>
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleCsvFile(f);
                e.target.value = '';
              }}
            />
            <div className="flex justify-end mt-4">
              <button
                type="button"
                onClick={() => setImportModal(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {loading && (
        <div className="fixed bottom-4 right-4 bg-white shadow-lg rounded-full px-4 py-2 flex items-center gap-2 text-sm text-slate-600">
          <Loader2 size={16} className="animate-spin" />
          Đang xử lý...
        </div>
      )}
    </div>
  );
}
