import { X, Printer, FileText, Download } from 'lucide-react';

export interface VoucherPrintData {
  code: string;
  voucher_date: string;
  employee_code: string | null;
  full_name: string;
  department: string | null;
  position: string | null;
  requested_by: string | null;
  approved_by: string | null;
  warehouse_keeper: string | null;
  deliverer: string | null;
  receiver_name: string | null;
  receiver_confirmed: boolean;
  delivery_status: string;
  note: string | null;
  attachment_name: string | null;
  items: { name: string; quantity: number; unit: string }[];
}

export default function VoucherPrintPreview({ data, onClose }: { data: VoucherPrintData; onClose: () => void }) {
  const statusLabels: Record<string, string> = {
    pending: 'Chờ giao',
    delivering: 'Đang giao',
    delivered: 'Đã giao',
    received: 'Đã nhận hàng',
    cancelled: 'Đã hủy',
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/60 print:bg-white">
      <div className="flex items-center justify-between px-6 py-3 bg-white shadow print:hidden">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <FileText size={18} className="text-blue-600" />
          Xem trước phiếu cấp phát
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition"
          >
            <Printer size={16} />
            In / Lưu PDF
          </button>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500" aria-label="Đóng">
            <X size={20} />
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-auto p-6 print:p-0 print:overflow-visible">
        <div
          id="print-area"
          className="print-area bg-white text-black p-8 mx-auto shadow-2xl print:shadow-none"
          style={{ fontFamily: "'Times New Roman', Times, serif", width: '210mm', minHeight: '148mm' }}
        >
          <div className="flex justify-between text-sm">
            <div>
              <p>Đơn vị: ..............................</p>
              <p className="mt-1">Số: {data.code}/BB-CPTT</p>
            </div>
            <div className="text-center">
              <p className="font-semibold uppercase">Cộng hòa xã hội chủ nghĩa Việt Nam</p>
              <p className="font-semibold border-b border-black pb-0.5">Độc lập - Tự do - Hạnh phúc</p>
            </div>
          </div>

          <h1 className="text-center text-xl font-bold uppercase mt-8 tracking-wide">Phiếu cấp phát vật tư</h1>
          <p className="text-center text-sm mt-1 mb-6">
            Mã phiếu: <b>{data.code}</b>
          </p>

          <table className="w-full text-sm leading-7">
            <tbody>
              <tr>
                <td className="w-56 align-top">Ngày cấp phát:</td>
                <td className="font-semibold">
                  {new Date(data.voucher_date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                </td>
              </tr>
              <tr>
                <td className="align-top">Mã nhân viên:</td>
                <td className="font-semibold">{data.employee_code || '..................'}</td>
              </tr>
              <tr>
                <td className="align-top">Họ tên người nhận:</td>
                <td className="font-semibold">{data.full_name}</td>
              </tr>
              <tr>
                <td className="align-top">Phòng ban:</td>
                <td className="font-semibold">{data.department || '..................'}</td>
              </tr>
              <tr>
                <td className="align-top">Chức vụ:</td>
                <td className="font-semibold">{data.position || '..................'}</td>
              </tr>
            </tbody>
          </table>

          <table className="w-full text-sm mt-4 border-collapse">
            <thead>
              <tr>
                <th className="border border-black px-2 py-1 text-left">STT</th>
                <th className="border border-black px-2 py-1 text-left">Tên vật tư</th>
                <th className="border border-black px-2 py-1 text-right">Số lượng</th>
                <th className="border border-black px-2 py-1 text-left">Đơn vị</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((i, idx) => (
                <tr key={i.name}>
                  <td className="border border-black px-2 py-1">{idx + 1}</td>
                  <td className="border border-black px-2 py-1">{i.name}</td>
                  <td className="border border-black px-2 py-1 text-right font-semibold">{i.quantity}</td>
                  <td className="border border-black px-2 py-1">{i.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <table className="w-full text-sm leading-7 mt-4">
            <tbody>
              <tr>
                <td className="w-56 align-top">Người đề nghị:</td>
                <td className="font-semibold">{data.requested_by || '..................'}</td>
              </tr>
              <tr>
                <td className="align-top">Người phê duyệt:</td>
                <td className="font-semibold">{data.approved_by || '..................'}</td>
              </tr>
              <tr>
                <td className="align-top">Người xuất kho:</td>
                <td className="font-semibold">{data.warehouse_keeper || '..................'}</td>
              </tr>
              <tr>
                <td className="align-top">Người giao:</td>
                <td className="font-semibold">{data.deliverer || '..................'}</td>
              </tr>
              <tr>
                <td className="align-top">Người nhận:</td>
                <td className="font-semibold">{data.receiver_name || data.full_name}</td>
              </tr>
              <tr>
                <td className="align-top">Tình trạng giao nhận:</td>
                <td className="font-semibold">{statusLabels[data.delivery_status] ?? data.delivery_status}</td>
              </tr>
              <tr>
                <td className="align-top">Xác nhận nhận hàng:</td>
                <td className="font-semibold">{data.receiver_confirmed ? 'Đã xác nhận' : 'Chưa xác nhận'}</td>
              </tr>
              <tr>
                <td className="align-top">Ghi chú:</td>
                <td>{data.note || '..................'}</td>
              </tr>
              {data.attachment_name && (
                <tr>
                  <td className="align-top">Biên bản đính kèm:</td>
                  <td>{data.attachment_name}</td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="grid grid-cols-2 gap-8 mt-10 text-sm text-center">
            <div>
              <p className="font-semibold uppercase">Người giao</p>
              <p className="italic text-xs mt-1">(Ký, ghi rõ họ tên)</p>
            </div>
            <div>
              <p className="font-semibold uppercase">Người nhận</p>
              <p className="italic text-xs mt-1">(Ký, ghi rõ họ tên)</p>
            </div>
          </div>
        </div>
      </div>
      {data.attachment_name && (
        <div className="px-6 py-2 bg-white text-xs text-slate-500 print:hidden flex items-center gap-1">
          <Download size={12} />
          File đính kèm: {data.attachment_name} (xem tại chi tiết phiếu)
        </div>
      )}
    </div>
  );
}
