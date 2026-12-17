import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AuthProvider } from "@/contexts/AuthContext";
import { TeamContextProvider } from "@/contexts/TeamContext";
import { OfflineSyncProvider } from "@/contexts/OfflineSyncContext";

// Signed-in area: these providers wrap the app pages only, so public pages
// (sales, legal, owner portal, issue reporting) stay free of account state.
// Each page under _app/ carries its own ProtectedRoute / PermissionGuard.
function ProtectedAppRoutes() {
  return (
    <AuthProvider>
      <TeamContextProvider>
        <OfflineSyncProvider>
          <Outlet />
        </OfflineSyncProvider>
      </TeamContextProvider>
    </AuthProvider>
  );
}

export const Route = createFileRoute("/_app")({
  component: () => <ProtectedAppRoutes />,
});
