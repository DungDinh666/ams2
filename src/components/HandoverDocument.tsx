interface HandoverDocumentProps {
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
}

export default function HandoverDocument({
  type,
  date,
  itemName,
  unit,
  quantity,
  reason,
  note,
  personName,
  personDepartment,
  issuerName,
}: HandoverDocumentProps) {
  const title =
    type === 'issue' ? 'BIÊN BẢN CẤP PHÁT VẬT TƯ' : 'BIÊN BẢN THU HỒI / TRẢ LẠI VẬT TƯ';

  return (
    <div
      id="print-area"
      className="print-area bg-white text-black p-8"
      style={{ fontFamily: "'Times New Roman', Times, serif", width: '210mm', minHeight: '148mm' }}
    >
      <div className="flex justify-between text-sm">
        <div>
          <p>Đơn vị: ..............................</p>
          <p className="mt-1">Số: ......./BB-{'CPTT'}</p>
        </div>
        <div className="text-center">
          <p className="font-semibold uppercase">Cộng hòa xã hội chủ nghĩa Việt Nam</p>
          <p className="font-semibold border-b border-black pb-0.5">Độc lập - Tự do - Hạnh phúc</p>
        </div>
      </div>

      <h1 className="text-center text-xl font-bold uppercase mt-8 tracking-wide">{title}</h1>
      <p className="text-center text-sm mt-1 mb-6">
        Về việc {type === 'issue' ? 'cấp phát đồ bảo hộ lao động / vật tư' : 'thu hồi, nhận trả lại đồ bảo hộ lao động / vật tư'}
      </p>

      <table className="w-full text-sm leading-7">
        <tbody>
          <tr>
            <td className="w-52 align-top">Họ và tên người {type === 'issue' ? 'nhận' : 'trả'}:</td>
            <td className="font-semibold">{personName}</td>
          </tr>
          <tr>
            <td className="align-top">Đơn vị / Phòng ban:</td>
            <td className="font-semibold">{personDepartment || '..........................................'}</td>
          </tr>
          <tr>
            <td className="align-top">Tên vật tư:</td>
            <td className="font-semibold">{itemName}</td>
          </tr>
          <tr>
            <td className="align-top">Số lượng:</td>
            <td className="font-semibold">
              {quantity} {unit}
            </td>
          </tr>
          <tr>
            <td className="align-top">Lý do:</td>
            <td>{reason || '..........................................'}</td>
          </tr>
          <tr>
            <td className="align-top">Ghi chú:</td>
            <td>{note || '..........................................'}</td>
          </tr>
          <tr>
            <td className="align-top">Ngày biên bản:</td>
            <td className="font-semibold">
              {date
                ? new Date(date).toLocaleDateString('vi-VN', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  })
                : '............/............/............'}
            </td>
          </tr>
        </tbody>
      </table>

      <p className="text-sm mt-4 leading-7">
        {type === 'issue'
          ? 'Người được cấp phát đã nhận đủ số lượng vật tư nêu trên, đồng ý chịu trách nhiệm bảo quản và sử dụng đúng mục đích.'
          : 'Bên trả lại đã giao đủ số lượng vật tư nêu trên và bên nhận lại đã kiểm nhận đầy đủ.'}
      </p>

      <div className="grid grid-cols-2 gap-8 mt-10 text-sm text-center">
        <div>
          <p className="font-semibold uppercase">Người {type === 'issue' ? 'giao (cấp phát)' : 'nhận lại'}</p>
          <p className="italic text-xs mt-1">(Ký, ghi rõ họ tên)</p>
          <p className="mt-6 font-semibold underline">{issuerName || ''}</p>
        </div>
        <div>
          <p className="font-semibold uppercase">Người {type === 'issue' ? 'nhận' : 'trả'}</p>
          <p className="italic text-xs mt-1">(Ký, ghi rõ họ tên)</p>
          <p className="mt-6 font-semibold underline">{personName}</p>
        </div>
      </div>
    </div>
  );
}
