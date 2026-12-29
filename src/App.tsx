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
import { AdminPage } from '@/pages/AdminPage';
import { SearchPage } from '@/pages/SearchPage';
import { PublicSharePage } from '@/pages/PublicSharePage';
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
        <Route path="knowledge" element={<Navigate to="/" replace />} />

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
          <Route path="public/:token" element={<PublicSharePage />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="admin" element={<Navigate to="/admin/requests" replace />} />
          <Route path="admin/:section" element={<AdminPage />} />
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
