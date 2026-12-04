import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, UserPlus, Shield, Info } from "lucide-react";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { InviteMemberDialog } from "@/components/team/InviteMemberDialog";
import { TeamMemberCard } from "@/components/team/TeamMemberCard";
import { useFeatureAccess } from "@/hooks/useFeatureAccess";
import { toast } from "@/hooks/use-toast";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatCard } from "@/components/shared/StatCard";
export default function Team() {
  const {
    teamMembers,
    isLoading,
    isInviting,
    inviteTeamMember,
    updateMemberPermissions,
    updateMemberRole,
    removeMember,
    resendInvite,
  } = useTeamMembers();

  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const { canAddTeamMember } = useFeatureAccess();

  const handleInviteClick = () => {
    if (!canAddTeamMember(teamMembers.length)) {
      toast({
        title: "Team member limit reached",
        description: "Start your trial to invite team members.",
        variant: "destructive",
      });
      return;
    }
    setShowInviteDialog(true);
  };

  const activeCount = teamMembers.filter((m) => m.status === "active").length;
  const pendingCount = teamMembers.filter((m) => m.status === "pending").length;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Team"
        actions={
          <Button onClick={handleInviteClick} className="gap-2">
            <UserPlus className="h-4 w-4" />
            Invite member
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <StatCard label="Total members" value={teamMembers.length} icon={Users} />
        <StatCard label="Active members" value={activeCount} icon={Shield} />
        <StatCard label="Pending invites" value={pendingCount} icon={UserPlus} />
      </div>

      {/* Info Card */}
      <Card className="glass-card border-info/20 bg-info/5">
        <CardContent className="p-4">
          <div className="flex gap-3">
            <Info className="h-5 w-5 text-info flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-info">How team invitations work</p>
              <p className="text-muted-foreground mt-1">
                When you invite someone, they'll receive an email with a link to create an account or sign in.
                Once they sign up with the invited email address, they'll automatically gain access to your shared data based on the permissions you set.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Team members List */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Team members
          </CardTitle>
          <CardDescription>
            Manage who has access to your ClawOps data
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          ) : teamMembers.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No team members yet"
              description="Invite technicians or managers to help run your operations."
              action={
                <Button onClick={handleInviteClick} className="gap-2">
                  <UserPlus className="h-4 w-4" />
                  Invite your first member
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              {teamMembers.map((member) => (
                <TeamMemberCard
                  key={member.id}
                  member={member}
                  onUpdatePermissions={updateMemberPermissions}
                  onUpdateRole={updateMemberRole}
                  onRemove={removeMember}
                  onResendInvite={resendInvite}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <InviteMemberDialog
        open={showInviteDialog}
        onOpenChange={setShowInviteDialog}
        onInvite={inviteTeamMember}
        isInviting={isInviting}
      />
    </div>
  );
}
