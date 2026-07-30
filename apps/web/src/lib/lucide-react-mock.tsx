import React from 'react';

const createIcon = (name: string) => {
  const IconComponent = (props: React.SVGProps<SVGSVGElement> & { className?: string }) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v4" />
      <path d="M12 16h.01" />
    </svg>
  );
  IconComponent.displayName = name;
  return IconComponent;
};

export const Users = createIcon('Users');
export const MapPin = createIcon('MapPin');
export const CalendarCheck = createIcon('CalendarCheck');
export const TrendingUp = createIcon('TrendingUp');
export const DollarSign = createIcon('DollarSign');
export const Activity = createIcon('Activity');
export const AlertCircle = createIcon('AlertCircle');
export const ArrowUpRight = createIcon('ArrowUpRight');
export const ArrowDownRight = createIcon('ArrowDownRight');
export const FileText = createIcon('FileText');
export const LayoutGrid = createIcon('LayoutGrid');
export const CheckCircle = createIcon('CheckCircle');
export const CheckCircle2 = createIcon('CheckCircle2');
export const Clock = createIcon('Clock');
export const XCircle = createIcon('XCircle');
export const AlertOctagon = createIcon('AlertOctagon');
export const BarChart2 = createIcon('BarChart2');
export const PieChart = createIcon('PieChart');
export const Search = createIcon('Search');
export const Filter = createIcon('Filter');
export const Layers = createIcon('Layers');
export const Navigation = createIcon('Navigation');
export const RefreshCw = createIcon('RefreshCw');
export const Shield = createIcon('Shield');
export const Zap = createIcon('Zap');
export const Sparkles = createIcon('Sparkles');
export const ScanLine = createIcon('ScanLine');
export const QrCode = createIcon('QrCode');
export const Car = createIcon('Car');
export const LogOut = createIcon('LogOut');
export const ShieldAlert = createIcon('ShieldAlert');
export const CreditCard = createIcon('CreditCard');
export const Banknote = createIcon('Banknote');
export const AlertTriangle = createIcon('AlertTriangle');
export const Calendar = createIcon('Calendar');
export const Plus = createIcon('Plus');
export const CalendarOff = createIcon('CalendarOff');
export const LineChart = createIcon('LineChart');
export const LayoutDashboard = createIcon('LayoutDashboard');
export const ListOrdered = createIcon('ListOrdered');
export const ReceiptText = createIcon('ReceiptText');
export const Star = createIcon('Star');
export const LifeBuoy = createIcon('LifeBuoy');
export const Settings = createIcon('Settings');
export const ShieldCheck = createIcon('ShieldCheck');
export const Bell = createIcon('Bell');
export const Menu = createIcon('Menu');
export const X = createIcon('X');
export const Tag = createIcon('Tag');
export const WalletCards = createIcon('WalletCards');
export const BarChart3 = createIcon('BarChart3');
export const CloudOff = createIcon('CloudOff');
export const Building2 = createIcon('Building2');
export const User = createIcon('User');
export const ArrowRight = createIcon('ArrowRight');
export const Lock = createIcon('Lock');
export const Mail = createIcon('Mail');
