import { NavLink } from "react-router-dom";
import {
  FiBox,
  FiUsers,
  FiShoppingCart,
  FiTrendingDown
} from "react-icons/fi";

export default function BottomNav() {
  const base = "flex min-w-16 flex-col items-center justify-center gap-1 px-2 py-1 text-[11px] font-medium";

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 flex min-h-16 justify-around border-t bg-white/95 px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-lg backdrop-blur">

      <NavLink
        to="/sales/list"
        className={({ isActive }) =>
          `${base} ${isActive ? "text-blue-600" : "text-gray-500"}`
        }
      >
        <FiShoppingCart size={22} />
        ការលក់
      </NavLink>
      <NavLink
        to="/products"
        className={({ isActive }) =>
          `${base} ${isActive ? "text-blue-600" : "text-gray-500"}`
        }
      >
        <FiBox size={22} />
        ផលិតផល
      </NavLink>

      <NavLink
        to="/customers"
        className={({ isActive }) =>
          `${base} ${isActive ? "text-blue-600" : "text-gray-500"}`
        }
      >
        <FiUsers size={22} />
        អតិថិជន
      </NavLink>

      <NavLink
        to="/spending"
        className={({ isActive }) =>
          `${base} ${isActive ? "text-blue-600" : "text-gray-500"}`
        }
      >
        <FiTrendingDown size={22} />
        កំណត់ត្រាចំណាយ
      </NavLink>

    </nav>
  );
}
