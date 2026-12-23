import { X, Printer, FileText } from 'lucide-react';
import HandoverDocument from '@/components/HandoverDocument';

interface PrintPreviewProps {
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
  onClose: () => void;
}

export default function PrintPreview(props: PrintPreviewProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/60 print:bg-white">
      <div className="flex items-center justify-between px-6 py-3 bg-white shadow print:hidden">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <FileText size={18} className="text-blue-600" />
          Xem trước biên bản
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition"
          >
            <Printer size={16} />
            In / Lưu PDF
          </button>
          <button
            type="button"
            onClick={props.onClose}
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 transition"
            aria-label="Đóng"
          >
            <X size={20} />
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-auto p-6 print:p-0 print:overflow-visible">
        <div className="mx-auto shadow-2xl print:shadow-none w-fit">
          <HandoverDocument {...props} />
        </div>
      </div>
    </div>
  );
}
