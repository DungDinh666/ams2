import { useState } from 'react';
import {
  Package,
  Users,
  Truck,
  ShoppingCart,
  PackagePlus,
  PackageMinus,
  ArrowRightLeft,
  Undo2,
  Boxes,
  BarChart3,
  Warehouse,
  ShieldCheck,
  LogOut,
  KeyRound,
} from 'lucide-react';
import { AuthProvider, useAuth } from '@/lib/auth';
import ChangePasswordModal from '@/components/ChangePasswordModal';
import LoginPage from '@/pages/LoginPage';
import CategoriesPage from '@/pages/CategoriesPage';
import PersonsPage from '@/pages/PersonsPage';
import SuppliersPage from '@/pages/SuppliersPage';
import PurchaseOrdersPage from '@/pages/PurchaseOrdersPage';
import StockInPage from '@/pages/StockInPage';
import StockOutPage from '@/pages/StockOutPage';
import HandoversPage from '@/pages/HandoversPage';
import ReturnsPage from '@/pages/ReturnsPage';
import InventoryPage from '@/pages/InventoryPage';
import ReportsPage from '@/pages/ReportsPage';
import RolesPage from '@/pages/RolesPage';

type Tab =
  | 'categories'
  | 'stock-out'
  | 'handovers'
  | 'returns'
  | 'stock-in'
  | 'purchases'
  | 'suppliers'
  | 'persons'
  | 'inventory'
  | 'reports'
  | 'roles';

// Sắp xếp theo luồng nghiệp vụ: danh mục → cấp phát → bàn giao → thu hồi → nhập hàng → danh mục hỗ trợ → tồn kho → báo cáo
const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'categories', label: 'Danh mục vật tư', icon: <Package size={18} /> },
  { id: 'stock-out', label: 'Phiếu cấp phát', icon: <PackageMinus size={18} /> },
  { id: 'handovers', label: 'Bàn giao', icon: <ArrowRightLeft size={18} /> },
  { id: 'returns', label: 'Thu hồi / hoàn trả', icon: <Undo2 size={18} /> },
  { id: 'stock-in', label: 'Nhập kho', icon: <PackagePlus size={18} /> },
  { id: 'purchases', label: 'Mua hàng', icon: <ShoppingCart size={18} /> },
  { id: 'suppliers', label: 'Nhà cung cấp', icon: <Truck size={18} /> },
  { id: 'persons', label: 'Nhân viên & phòng ban', icon: <Users size={18} /> },
  { id: 'inventory', label: 'Tồn kho', icon: <Boxes size={18} /> },
  { id: 'reports', label: 'Báo cáo', icon: <BarChart3 size={18} /> },
  { id: 'roles', label: 'Phân quyền', icon: <ShieldCheck size={18} /> },
];

function Shell() {
  const { session, profile, loading, isAdmin, signOut } = useAuth();
  const [tab, setTab] = useState<Tab>('categories');
  const [showChangePw, setShowChangePw] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center text-slate-500">Đang tải...</div>
    );
  }

  if (!session) {
    return <LoginPage />;
  }

  const renderPage = () => {
    switch (tab) {
      case 'categories':
        return <CategoriesPage />;
      case 'persons':
        return <PersonsPage />;
      case 'suppliers':
        return <SuppliersPage />;
      case 'purchases':
        return <PurchaseOrdersPage />;
      case 'stock-in':
        return <StockInPage />;
      case 'stock-out':
        return <StockOutPage />;
      case 'handovers':
        return <HandoversPage />;
      case 'returns':
        return <ReturnsPage />;
      case 'inventory':
        return <InventoryPage />;
      case 'reports':
        return <ReportsPage />;
      case 'roles':
        return <RolesPage />;
    }
  };

  const visibleTabs = tabs.filter((t) => t.id !== 'roles' || isAdmin);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col lg:flex-row">
      {/* Sidebar dọc */}
      <aside className="lg:w-64 lg:min-h-screen bg-slate-900 text-white flex flex-col">
        <div className="px-4 sm:px-6 lg:px-5 py-4 flex items-center gap-3 border-b border-slate-800">
          <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
            <Warehouse size={20} />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold leading-tight tracking-wide text-sm sm:text-base">AMS – KHO HÀNH CHÍNH</h1>
            <p className="text-xs text-slate-400 hidden sm:block">Quản lý vật tư · Tài sản · Cấp phát</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-3">
          <div className="flex lg:flex-col overflow-x-auto lg:overflow-x-visible px-2 gap-1">
            {visibleTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium whitespace-nowrap rounded-lg transition ${
                  tab === t.id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>
        </nav>

        <div className="border-t border-slate-800 px-4 py-3 flex items-center gap-2">
          <div className="flex-1 min-w-0 hidden sm:block">
            <div className="text-sm font-medium truncate">{profile?.full_name || profile?.email}</div>
            <div className="text-xs text-slate-400 flex items-center gap-1">
              {isAdmin && <ShieldCheck size={12} className="text-emerald-400" />}
              {isAdmin ? 'Quản trị viên' : 'Người dùng'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowChangePw(true)}
            title="Đổi mật khẩu"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition shrink-0"
          >
            <KeyRound size={18} />
          </button>
          <button
            type="button"
            onClick={() => signOut()}
            title="Đăng xuất"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition shrink-0"
          >
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 px-4 sm:px-6 py-6">{renderPage()}</main>

      {showChangePw && <ChangePasswordModal onClose={() => setShowChangePw(false)} />}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
