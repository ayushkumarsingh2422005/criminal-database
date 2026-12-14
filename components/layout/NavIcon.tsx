import {
  FaBuildingColumns,
  FaHouse,
  FaMagnifyingGlass,
  FaPlus,
  FaRightLeft,
  FaSquareCheck,
  FaTriangleExclamation,
  FaUsers,
  FaUserShield,
} from "react-icons/fa6";
import type { NavIconKey } from "@/lib/nav";

const ICONS: Record<NavIconKey, React.ComponentType<{ className?: string }>> = {
  home: FaHouse,
  search: FaMagnifyingGlass,
  verification: FaSquareCheck,
  criminals: FaUsers,
  transfer: FaRightLeft,
  officers: FaUserShield,
  admin: FaBuildingColumns,
  add: FaPlus,
  alert: FaTriangleExclamation,
};

export function NavIcon({ name, className = "h-3.5 w-3.5" }: { name: NavIconKey; className?: string }) {
  const Icon = ICONS[name];
  return <Icon className={className} />;
}
