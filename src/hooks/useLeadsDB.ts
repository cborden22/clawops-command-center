import { defined } from "@/lib/utils";
import { supabase } from '@/integrations/supabase/client';
import { useCachedData } from '@/hooks/useCachedData';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useTeamContext } from '@/contexts/TeamContext';

export type LeadStatus = 'new' | 'contacted' | 'negotiating' | 'won' | 'lost';
export type LeadPriority = 'hot' | 'warm' | 'cold';
export type ActivityType = 'call' | 'email' | 'meeting' | 'site_visit' | 'note';

export interface Lead {
  id: string;
  user_id: string;
  business_name: string;
  address: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  status: LeadStatus;
  priority: LeadPriority | null;
  estimated_machines: number | null;
  estimated_revenue: number | null;
  source: string | null;
  next_follow_up: string | null;
  target_install_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  converted_location_id: string | null;
}

export interface LeadActivity {
  id: string;
  lead_id: string;
  user_id: string;
  activity_type: ActivityType;
  description: string;
  created_at: string;
}

export interface CreateLeadInput {
  business_name: string;
  address?: string | undefined;
  contact_name?: string | undefined;
  contact_phone?: string | undefined;
  contact_email?: string | undefined;
  status?: LeadStatus | undefined;
  priority?: LeadPriority | undefined;
  estimated_machines?: number | undefined;
  estimated_revenue?: number | undefined;
  source?: string | undefined;
  next_follow_up?: string | undefined;
  target_install_date?: string | null | undefined;
  notes?: string | undefined;
}

export interface UpdateLeadInput extends Partial<CreateLeadInput> {
  converted_location_id?: string | undefined;
}

export interface CreateActivityInput {
  lead_id: string;
  activity_type: ActivityType;
  description: string;
}

export function useLeadsDB() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { effectiveUserId } = useTeamContext();
  const queryKey = ['leads', effectiveUserId || user?.id] as const;
  const { data, isLoading, setData: setLeads, refetch: fetchLeads } = useCachedData<Lead[]>(
    queryKey,
    async () => {
      // RLS handles access control - owners see own data, team members see owner data via has_team_permission()
      const { data, error } = await supabase
        .from('leads')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data as Lead[]) || [];
    },
    !!user,
    (error) => {
      console.error('Error fetching leads:', error);
      toast({ title: 'Error', description: 'Failed to load leads', variant: 'destructive' });
    },
  );
  const leads = data ?? [];

  const createLead = async (input: CreateLeadInput): Promise<Lead | null> => {
    if (!user || !effectiveUserId) return null;

    try {
      const { data, error } = await supabase
        .from('leads')
        .insert(defined({
          ...input,
          user_id: effectiveUserId,           // Owner's ID (for RLS visibility)
          created_by_user_id: user.id,        // Actual creator (for attribution)
          status: input.status || 'new',
          priority: input.priority || 'warm',
        }))
        .select()
        .single();

      if (error) throw error;
      
      const newLead = data as Lead;
      setLeads(prev => [newLead, ...prev]);
      
      toast({
        title: 'Lead Created',
        description: `${input.business_name} has been added to your pipeline`,
      });
      
      return newLead;
    } catch (error: any) {
      console.error('Error creating lead:', error);
      toast({
        title: 'Error',
        description: 'Failed to create lead',
        variant: 'destructive',
      });
      return null;
    }
  };

  const updateLead = async (id: string, input: UpdateLeadInput): Promise<Lead | null> => {
    if (!user) return null;

    try {
      const { data, error } = await supabase
        .from('leads')
        .update(defined(input))
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      
      const updatedLead = data as Lead;
      setLeads(prev => prev.map(l => l.id === id ? updatedLead : l));
      
      return updatedLead;
    } catch (error: any) {
      console.error('Error updating lead:', error);
      toast({
        title: 'Error',
        description: 'Failed to update lead',
        variant: 'destructive',
      });
      return null;
    }
  };

  const updateLeadStatus = async (id: string, status: LeadStatus): Promise<boolean> => {
    const result = await updateLead(id, { status });
    if (result) {
      toast({
        title: 'Status Updated',
        description: `Lead moved to ${status}`,
      });
    }
    return !!result;
  };

  const deleteLead = async (id: string): Promise<boolean> => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from('leads')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      setLeads(prev => prev.filter(l => l.id !== id));
      
      toast({
        title: 'Lead Deleted',
        description: 'The lead has been removed',
      });
      
      return true;
    } catch (error: any) {
      console.error('Error deleting lead:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete lead',
        variant: 'destructive',
      });
      return false;
    }
  };

  // Activity functions
  const fetchActivities = async (leadId: string): Promise<LeadActivity[]> => {
    if (!user) return [];

    try {
      const { data, error } = await supabase
        .from('lead_activities')
        .select('*')
        .eq('lead_id', leadId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data as LeadActivity[]) || [];
    } catch (error: any) {
      console.error('Error fetching activities:', error);
      return [];
    }
  };

  const createActivity = async (input: CreateActivityInput): Promise<LeadActivity | null> => {
    if (!user || !effectiveUserId) return null;

    try {
      const { data, error } = await supabase
        .from('lead_activities')
        .insert({
          ...input,
          user_id: effectiveUserId,           // Owner's ID (for RLS visibility)
          created_by_user_id: user.id,        // Actual creator (for attribution)
        })
        .select()
        .single();

      if (error) throw error;
      
      toast({
        title: 'Activity Logged',
        description: 'Activity has been added to the timeline',
      });
      
      return data as LeadActivity;
    } catch (error: any) {
      console.error('Error creating activity:', error);
      toast({
        title: 'Error',
        description: 'Failed to log activity',
        variant: 'destructive',
      });
      return null;
    }
  };

  // Helper functions
  const getLeadsByStatus = (status: LeadStatus): Lead[] => {
    return leads.filter(l => l.status === status);
  };

  const getLeadsWithFollowUpDue = (): Lead[] => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    
    return leads.filter(l => {
      if (!l.next_follow_up || l.status === 'won' || l.status === 'lost') return false;
      return new Date(l.next_follow_up) <= today;
    });
  };

  const getLeadStats = () => {
    const total = leads.length;
    const byStatus = {
      new: leads.filter(l => l.status === 'new').length,
      contacted: leads.filter(l => l.status === 'contacted').length,
      negotiating: leads.filter(l => l.status === 'negotiating').length,
      won: leads.filter(l => l.status === 'won').length,
      lost: leads.filter(l => l.status === 'lost').length,
    };
    const followUpsDue = getLeadsWithFollowUpDue().length;
    const conversionRate = byStatus.won + byStatus.lost > 0
      ? Math.round((byStatus.won / (byStatus.won + byStatus.lost)) * 100)
      : 0;

    return { total, byStatus, followUpsDue, conversionRate };
  };

  return {
    leads,
    isLoading,
    fetchLeads,
    createLead,
    updateLead,
    updateLeadStatus,
    deleteLead,
    fetchActivities,
    createActivity,
    getLeadsByStatus,
    getLeadsWithFollowUpDue,
    getLeadStats,
  };
}
