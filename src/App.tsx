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
import { SearchPage } from '@/pages/SearchPage';
import { SharePage } from '@/pages/SharePage';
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
          <Route path="share/:docId" element={<SharePage />} />
          <Route path="search" element={<SearchPage />} />
          {/* Помощник скрыт в ICE-скоупе; полный образ — archive/yadro-kb-2.0 */}
          <Route path="assistant" element={<Navigate to="/" replace />} />
          <Route path="meetings" element={<Navigate to="/" replace />} />
          <Route path="meeting/:meetingId" element={<Navigate to="/" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </AppProvider>
  );
}
