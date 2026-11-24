import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LandingShell } from '@/components/layout/LandingShell';
import { ScrollToTop } from '@/components/layout/ScrollToTop';
import { DashboardPage } from '@/pages/DashboardPage';
import { FavoritesPage } from '@/pages/FavoritesPage';
import { FolderPage } from '@/pages/FolderPage';
import { LandingPage } from '@/pages/LandingPage';
import { LibrarySectionPage } from '@/pages/LibrarySectionPage';
import { OrgWikiPage } from '@/pages/OrgWikiPage';
import { PopularPage } from '@/pages/PopularPage';
import { ScopeFoldersPage } from '@/pages/ScopeFoldersPage';
import { AssistantPage } from '@/pages/AssistantPage';
import { SearchPage } from '@/pages/SearchPage';
import { AppProvider } from '@/state/AppContext';

export default function App() {
  return (
    <AppProvider>
      <ScrollToTop />
      <Routes>
        <Route element={<LandingShell />}>
          <Route index element={<LandingPage />} />
        </Route>

        <Route element={<AppShell />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="library/frequent" element={<Navigate to="/popular" replace />} />
          <Route path="library/:section" element={<LibrarySectionPage />} />
          <Route path="folders/:scope" element={<ScopeFoldersPage />} />
          <Route path="popular" element={<PopularPage />} />
          <Route path="favorites" element={<FavoritesPage />} />
          <Route path="org-wiki" element={<OrgWikiPage />} />
          <Route path="folder/:folderId" element={<FolderPage />} />
          <Route path="folder/:folderId/upload" element={<FolderPage uploadOpen />} />
          <Route path="assistant" element={<AssistantPage />} />
          <Route path="search" element={<SearchPage />} />
          {/* Встречи скрыты: конфликт с «Мои совещания»; знание из встречи — через чип ассистента */}
          <Route path="meetings" element={<Navigate to="/" replace />} />
          <Route path="meeting/:meetingId" element={<Navigate to="/" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </AppProvider>
  );
}
