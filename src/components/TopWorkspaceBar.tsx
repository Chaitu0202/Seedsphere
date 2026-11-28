import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Bookmark,
  ChevronDown,
  CloudRain,
  Settings,
  ShoppingBag,
  Sprout,
  User,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { SearchBar } from './SearchBar';

export const TopWorkspaceBar: React.FC = () => {
  const {
    userName,
    selectedRegion,
    navigate,
    setMoreSubPage,
    savedSeedIds,
    cartCount,
    setIsCartOpen,
    isAlertsOpen,
    setIsAlertsOpen,
    unitsSystem,
    setUnitsSystem,
  } = useAppState();

  const [profileOpen, setProfileOpen] = useState(false);
  const alertsRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (alertsRef.current && !alertsRef.current.contains(e.target as Node)) {
        setIsAlertsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [setIsAlertsOpen]);

  const initials = userName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'SS';

  const alerts = [
    {
      id: 'drought',
      icon: AlertTriangle,
      tone: 'text-amber-600 bg-amber-50',
      title: `Drought Risk – ${selectedRegion.climateRisks.drought}`,
      detail: `${selectedRegion.name} (${selectedRegion.climateRisks.periodBasis})`,
      action: () => {
        setIsAlertsOpen(false);
        navigate('climate');
      },
    },
    {
      id: 'rain',
      icon: CloudRain,
      tone: 'text-[#263C91] bg-blue-50',
      title: `Rainfall Baseline: ${selectedRegion.avgRainfallMm} mm/yr`,
      detail: `Inspect seasonal curves & NASA POWER telemetry`,
      action: () => {
        setIsAlertsOpen(false);
        navigate('climate');
      },
    },
    {
      id: 'sow',
      icon: Sprout,
      tone: 'text-[#488D2B] bg-[#EAF2E5]',
      title: `Top Soil: ${selectedRegion.majorSoilType}`,
      detail: `View matched traditional varieties for ${selectedRegion.name}`,
      action: () => {
        setIsAlertsOpen(false);
        navigate('recommendations');
      },
    },
  ];

  return (
    <div className="hidden lg:flex sticky top-0 z-30 h-16 px-6 items-center justify-between gap-6 bg-[#F8FAF4]/92 backdrop-blur-md border-b border-[#DCE6D8]/70">
      <div className="flex-1 max-w-xl">
        <SearchBar
          compact
          enableShortcut
          placeholder="Search seeds, regions, or insights... (Ctrl + /)"
        />
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {/* Marketplace Cart Trigger */}
        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          aria-label="Open Seed Marketplace cart"
          className="relative h-10 px-3 rounded-full bg-white border border-[#DCE6D8] hover:bg-[#EAF2E5] flex items-center gap-2 text-xs font-medium text-[#152A21] transition-colors cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4 text-[#173B2B]" />
          <span className="hidden xl:inline whitespace-nowrap">Cart</span>
          {cartCount > 0 && (
            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#488D2B] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
              {cartCount}
            </span>
          )}
        </button>

        {/* Regional Alerts Bell + Popover */}
        <div ref={alertsRef} className="relative">
          <button
            type="button"
            onClick={() => setIsAlertsOpen(!isAlertsOpen)}
            aria-label="View regional agricultural alerts"
            className="relative w-10 h-10 rounded-full bg-white border border-[#DCE6D8] hover:bg-[#EAF2E5] flex items-center justify-center text-[#152A21] transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#488D2B] text-white text-[9px] font-bold flex items-center justify-center">
              {alerts.length}
            </span>
          </button>

          {isAlertsOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white border border-[#DCE6D8] shadow-xl p-3 space-y-2 z-40">
              <div className="flex items-center justify-between px-1 pb-1 border-b border-[#DCE6D8]/70">
                <span className="text-xs font-semibold text-[#152A21]">
                  Regional Intelligence Alerts
                </span>
                <span className="text-[11px] text-[#66746B]">{selectedRegion.code}</span>
              </div>
              {alerts.map((a) => {
                const Icon = a.icon;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={a.action}
                    className="w-full flex items-start gap-2.5 p-2 rounded-xl hover:bg-[#F8FAF4] text-left transition-colors cursor-pointer"
                  >
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${a.tone}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#152A21] truncate">{a.title}</p>
                      <p className="text-[11px] text-[#66746B] line-clamp-1">{a.detail}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* User Profile Pill + Quick Settings Menu */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((p) => !p)}
            aria-label="Open profile and workspace preferences"
            className="h-10 pl-1.5 pr-3 rounded-full bg-white border border-[#DCE6D8] hover:bg-[#EAF2E5] flex items-center gap-2 transition-colors cursor-pointer"
          >
            <span className="w-7 h-7 rounded-full bg-[#173B2B] text-white text-xs font-semibold flex items-center justify-center">
              {initials}
            </span>
            <span className="text-xs font-medium text-[#152A21] max-w-[110px] truncate hidden xl:inline">
              {userName}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#66746B]" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white border border-[#DCE6D8] shadow-xl p-3 space-y-2 z-40">
              <div className="px-2 py-1.5 border-b border-[#DCE6D8]/70">
                <p className="text-xs font-semibold text-[#152A21] truncate">{userName}</p>
                <p className="text-[11px] text-[#66746B] truncate">
                  Active Region: {selectedRegion.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setMoreSubPage('saved');
                  navigate('more');
                }}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-[#F8FAF4] text-xs text-[#152A21] cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Bookmark className="w-3.5 h-3.5 text-[#488D2B]" />
                  Saved Varieties
                </span>
                <span className="font-mono-tabular font-semibold text-[#66746B]">
                  {savedSeedIds.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setUnitsSystem(unitsSystem === 'metric' ? 'imperial' : 'metric')
                }
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-[#F8FAF4] text-xs text-[#152A21] cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-[#263C91]" />
                  Units
                </span>
                <span className="font-semibold text-[#173B2B]">
                  {unitsSystem === 'metric' ? 'Metric (mm / °C)' : 'Imperial (in / °F)'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setMoreSubPage('settings');
                  navigate('more');
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl hover:bg-[#F8FAF4] text-xs text-[#152A21] cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-[#66746B]" />
                Workspace Settings
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
