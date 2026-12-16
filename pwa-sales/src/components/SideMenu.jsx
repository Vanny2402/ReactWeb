import { NavLink, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  FiX,
  FiShoppingCart,
  FiShoppingBag,
  FiDollarSign,
  FiClock,
  FiLogOut,
  FiFileText,
  FiTrendingDown,
} from "react-icons/fi";
import api, { clearCsrfToken, refreshCsrfToken } from "../api/api";

export default function SideMenu({ isOpen, onClose }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const linkClass = ({ isActive }) =>
    `group flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
      isActive
        ? "bg-blue-600 text-white shadow-sm shadow-blue-600/20"
        : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
    }`;

  const handleLogout = async () => {
    try {
      await refreshCsrfToken();
      await api.post("/auth/logout");
    } catch (error) {
      if (error.response?.status !== 401) {
        console.error("Logout request failed", error);
        alert("មិនអាចចាកចេញបានទេ។ សូមព្យាយាមម្ដងទៀត។");
        return;
      }
    }

    clearCsrfToken();
    queryClient.clear();
    onClose();
    navigate("/", { replace: true });
  };

  return (
    <div
      className={`fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[60] transition-opacity duration-200 ${
        isOpen ? "opacity-100 visible" : "opacity-0 invisible"
      }`}
      onClick={onClose}
    >
      <aside
        className={`absolute left-0 top-0 h-full max-h-dvh w-72 bg-white shadow-2xl border-r border-gray-100 flex flex-col transition-transform duration-200 ease-out ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
          <h2 className="text-lg font-bold text-gray-800 tracking-tight">
            មីនុយ
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors cursor-pointer"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-1.5">
          <NavLink to="/purchases" end onClick={onClose} className={linkClass}>
            <FiShoppingBag size={18} className="shrink-0" />
            <span>ទិញចូល</span>
          </NavLink>

          <NavLink to="/purchases/pending" onClick={onClose} className={linkClass}>
            <FiClock size={18} className="shrink-0" />
            <span>ទំនិញត្រូវទិញ</span>
          </NavLink>

          {/* <NavLink to="/spending" onClick={onClose} className={linkClass}>
            <FiTrendingDown size={18} className="shrink-0" />
            <span>កំណត់ត្រាចំណាយ</span>
          </NavLink> */}

          <NavLink to="/sales/list" onClick={onClose} className={linkClass}>
            <FiShoppingCart size={18} className="shrink-0" />
            <span>ការលក់</span>
          </NavLink>

          <NavLink to="/payments" onClick={onClose} className={linkClass}>
            <FiDollarSign size={18} className="shrink-0" />
            <span>ការបង់ប្រាក់</span>
          </NavLink>

          <NavLink
            to="/customers/debt-export"
            onClick={onClose}
            className={linkClass}
          >
            <FiFileText size={18} className="shrink-0" />
            <span>បោះពុម្ពបញ្ជីបំណុល</span>
          </NavLink>
        </nav>

        {/* Dedicated Logout Footer with bottom bar clearance */}
        <div
          className="shrink-0 px-3.5 pt-3.5 pb-[calc(1rem+env(safe-area-inset-bottom))] border-t border-gray-100 bg-gray-50/60"
        >
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-600 bg-red-50/70 hover:bg-red-100/80 active:bg-red-100 transition-colors cursor-pointer"
          >
            <FiLogOut size={18} className="shrink-0" />
            <span>ចាកចេញ</span>
          </button>
        </div>
      </aside>
    </div>
  );
}