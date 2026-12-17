import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { Redirect } from "@/components/shared/Redirect";
import { useMyTeamPermissions, MyPermissions } from "@/hooks/useMyTeamPermissions";

interface PermissionGuardProps {
  children: React.ReactNode;
  requiredPermission: keyof MyPermissions;
}

/**
 * Route-level permission guard.
 * Owners always pass. Team members are checked against their specific permission.
 * Unauthorized users are redirected to the dashboard.
 */
export function PermissionGuard({ children, requiredPermission }: PermissionGuardProps) {
  const permissions = useMyTeamPermissions();

  if (permissions.isLoading) {
    return (
      <PageSkeleton />
    );
  }

  if (permissions.isOwner) return <>{children}</>;

  if (!permissions[requiredPermission]) {
    return <Redirect to="/" />;
  }

  return <>{children}</>;
}
