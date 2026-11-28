import React, { Suspense, lazy } from 'react';
import { AppStateProvider, useAppState } from './context/AppStateContext';
import { AppHeader } from './components/AppHeader';
import { BottomNav } from './components/BottomNav';
import { DesktopSidebar } from './components/DesktopSidebar';
import { TopWorkspaceBar } from './components/TopWorkspaceBar';
import { SideDrawer } from './components/SideDrawer';
import { FilterSheet } from './components/FilterSheet';
import { DemoModal } from './components/DemoModal';
import { SiaAssistant } from './components/SiaAssistant';
import { CartDrawer } from './components/CartDrawer';
import { HomeScreen } from './screens/HomeScreen';
import { ExploreScreen } from './screens/ExploreScreen';

const RegionalProfileScreen = lazy(() =>
  import('./screens/RegionalProfileScreen').then((m) => ({ default: m.RegionalProfileScreen }))
);
const VarietiesScreen = lazy(() =>
  import('./screens/VarietiesScreen').then((m) => ({ default: m.VarietiesScreen }))
);
const SeedProfileScreen = lazy(() =>
  import('./screens/SeedProfileScreen').then((m) => ({ default: m.SeedProfileScreen }))
);
const ComparisonScreen = lazy(() =>
  import('./screens/ComparisonScreen').then((m) => ({ default: m.ComparisonScreen }))
);
const ClimateScreen = lazy(() =>
  import('./screens/ClimateScreen').then((m) => ({ default: m.ClimateScreen }))
);
const SoilScreen = lazy(() =>
  import('./screens/SoilScreen').then((m) => ({ default: m.SoilScreen }))
);
const RecommendationsScreen = lazy(() =>
  import('./screens/RecommendationsScreen').then((m) => ({ default: m.RecommendationsScreen }))
);
const Simulation3DScreen = lazy(() =>
  import('./screens/Simulation3DScreen').then((m) => ({ default: m.Simulation3DScreen }))
);
const SatelliteScreen = lazy(() =>
  import('./screens/SatelliteScreen').then((m) => ({ default: m.SatelliteScreen }))
);
const KnowledgeGraphScreen = lazy(() =>
  import('./screens/KnowledgeGraphScreen').then((m) => ({ default: m.KnowledgeGraphScreen }))
);
const DirectoryScreen = lazy(() =>
  import('./screens/DirectoryScreen').then((m) => ({ default: m.DirectoryScreen }))
);
const ResearchScreen = lazy(() =>
  import('./screens/ResearchScreen').then((m) => ({ default: m.ResearchScreen }))
);
const MoreScreen = lazy(() =>
  import('./screens/MoreScreen').then((m) => ({ default: m.MoreScreen }))
);
const PersonalizedRegionScreen = lazy(() =>
  import('./screens/PersonalizedRegionScreen').then((m) => ({
    default: m.PersonalizedRegionScreen,
  }))
);
const MarketplaceScreen = lazy(() =>
  import('./screens/MarketplaceScreen').then((m) => ({ default: m.MarketplaceScreen }))
);

const ScreenSkeleton: React.FC = () => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-28 space-y-5 animate-pulse">
    <div className="h-7 w-44 rounded-full bg-[#EAF2E5]" />
    <div className="h-10 w-80 max-w-full rounded-2xl bg-[#EAF2E5]" />
    <div className="h-64 w-full rounded-3xl bg-white border border-[#DCE6D8]" />
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div className="h-32 rounded-2xl bg-white border border-[#DCE6D8]" />
      <div className="h-32 rounded-2xl bg-white border border-[#DCE6D8]" />
      <div className="h-32 rounded-2xl bg-white border border-[#DCE6D8]" />
    </div>
  </div>
);

const AppShell: React.FC = () => {
  const { activeScreen } = useAppState();

  const renderScreen = () => {
    switch (activeScreen) {
      case 'home':
        return <HomeScreen />;
      case 'explore':
        return <ExploreScreen />;
      case 'regional-profile':
        return <RegionalProfileScreen />;
      case 'varieties':
        return <VarietiesScreen />;
      case 'seed-profile':
        return <SeedProfileScreen />;
      case 'comparison':
        return <ComparisonScreen />;
      case 'climate':
        return <ClimateScreen />;
      case 'soil':
        return <SoilScreen />;
      case 'recommendations':
        return <RecommendationsScreen />;
      case 'simulation-3d':
        return <Simulation3DScreen />;
      case 'satellite':
        return <SatelliteScreen />;
      case 'knowledge-graph':
        return <KnowledgeGraphScreen />;
      case 'directory':
        return <DirectoryScreen />;
      case 'research':
        return <ResearchScreen />;
      case 'more':
        return <MoreScreen />;
      case 'personalized-region':
        return <PersonalizedRegionScreen />;
      case 'marketplace':
        return <MarketplaceScreen />;
      default:
        return <HomeScreen />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAF4] text-[#152A21] flex">
      <DesktopSidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <AppHeader />
        <TopWorkspaceBar />
        <main className="flex-1">
          <Suspense fallback={<ScreenSkeleton />}>{renderScreen()}</Suspense>
        </main>
      </div>
      <BottomNav />
      <SideDrawer />
      <FilterSheet />
      <CartDrawer />
      <DemoModal />
      <SiaAssistant />
    </div>
  );
};

export default function App() {
  return (
    <AppStateProvider>
      <AppShell />
    </AppStateProvider>
  );
}
