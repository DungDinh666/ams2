export type PersonRole = 'issuer' | 'receiver' | 'both';

export type AssetStatus = 'in_use' | 'in_stock' | 'broken' | 'disposed';

export type TransactionType = 'issue' | 'return';

export interface Zone {
  id: string;
  name: string;
  location: string | null;
  note: string | null;
  created_at: string;
}

export interface Person {
  id: string;
  full_name: string;
  role: PersonRole;
  department: string | null;
  phone: string | null;
  employee_code: string | null;
  position: string | null;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  code: string | null;
  unit: string;
  stock: number;
  min_stock: number;
  is_protective_equipment: boolean;
  group_id: string | null;
  created_at: string;
}

export interface CategoryGroup {
  id: string;
  name: string;
  note: string | null;
  created_at: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  tax_code: string | null;
  note: string | null;
  created_at: string;
}

export interface PurchaseOrder {
  id: string;
  supplier_id: string | null;
  order_date: string;
  status: 'draft' | 'ordered' | 'received';
  note: string | null;
  created_at: string;
}

export interface PurchaseOrderItem {
  id: string;
  po_id: string;
  category_id: string;
  quantity: number;
  unit_price: number | null;
}

export interface StockIn {
  id: string;
  category_id: string;
  quantity: number;
  in_date: string;
  supplier_id: string | null;
  po_id: string | null;
  unit_price: number | null;
  note: string | null;
  created_at: string;
}

export interface Handover {
  id: string;
  asset_id: string | null;
  category_id: string | null;
  quantity: number | null;
  from_zone_id: string | null;
  to_zone_id: string | null;
  receiver_id: string | null;
  handover_date: string;
  note: string | null;
  created_at: string;
}

export type DeliveryStatus = 'pending' | 'delivering' | 'delivered' | 'received' | 'cancelled';

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  pending: 'Chờ giao',
  delivering: 'Đang giao',
  delivered: 'Đã giao',
  received: 'Đã nhận hàng',
  cancelled: 'Đã hủy',
};

export interface IssueVoucher {
  id: string;
  code: string;
  voucher_date: string;
  person_id: string | null;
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
  delivery_status: DeliveryStatus;
  note: string | null;
  attachment_url: string | null;
  attachment_name: string | null;
  created_at: string;
}

export interface IssueVoucherItem {
  id: string;
  voucher_id: string;
  category_id: string;
  quantity: number;
  unit: string | null;
}

export type UserRole = 'admin' | 'user';

export interface Profile {
  id: string;
  email: string;
  role: UserRole;
  full_name: string | null;
  auth_type: 'local' | 'domain' | null;
  created_at: string;
}

export interface Asset {
  id: string;
  name: string;
  code: string | null;
  zone_id: string | null;
  status: AssetStatus;
  purchase_date: string | null;
  value: number | null;
  note: string | null;
  created_at: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  category_id: string;
  person_id: string;
  issuer_id: string | null;
  quantity: number;
  transaction_date: string;
  reason: string | null;
  note: string | null;
  created_at: string;
}

export const ASSET_STATUS_LABELS: Record<AssetStatus, string> = {
  in_use: 'Đang sử dụng',
  in_stock: 'Trong kho',
  broken: 'Hỏng / sửa chữa',
  disposed: 'Thanh lý',
};

export const PERSON_ROLE_LABELS: Record<PersonRole, string> = {
  issuer: 'Người cấp phát',
  receiver: 'Người nhận',
  both: 'Cấp phát & nhận',
};
