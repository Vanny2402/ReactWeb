import { NavLink, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  FiX,
  FiShoppingCart,
  FiShoppingBag,
  FiLogOut,
  FiFileText,
} from "react-icons/fi";
import api, { clearCsrfToken, refreshCsrfToken } from "../api/api";

export default function SideMenu({ isOpen, onClose }) {
  const base = "flex items-center gap-3 text-gray-700";
  const navigate = useNavigate();
  const queryClient = useQueryClient();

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
      className={`fixed inset-0 bg-black bg-opacity-30 z-50 transition-opacity ${
        isOpen ? "opacity-100 visible" : "opacity-0 invisible"
      }`}
      onClick={onClose}
    >
      <div
        className={`absolute left-0 top-0 h-full w-64 bg-white shadow-lg p-5 transition-transform 
        ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-semibold">មីនុយ</h2>
          <FiX size={22} onClick={onClose} className="cursor-pointer" />
        </div>

        <nav className="flex flex-col gap-4 h-full">
          <NavLink
            to="/purchases"
            onClick={onClose}
            className={({ isActive }) =>
              `${base} ${isActive ? "text-blue-600 font-semibold" : ""}`
            }
          >
            <FiShoppingBag size={22} />
            ទិញចូល
          </NavLink>

          <NavLink
            to="/sales/list"
            onClick={onClose}
            className={({ isActive }) =>
              `${base} ${isActive ? "text-blue-600 font-semibold" : ""}`
            }
          >
            <FiShoppingCart size={18} /> ការលក់
          </NavLink>

          <NavLink
            to="/customers/debt-export"
            onClick={onClose}
            className={({ isActive }) =>
              `${base} ${isActive ? "text-blue-600 font-semibold" : ""}`
            }
          >
            <FiFileText size={18} />
            បោះពុម្ពបញ្ជីអតិថិជនដែលមានបំណុល
          </NavLink>

          <button type="button" onClick={handleLogout} className={base}>
            <FiLogOut size={18} /> ចាកចេញ
          </button>
        </nav>
      </div>
    </div>
  );
}
