import { defined } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useCachedData } from "@/hooks/useCachedData";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { useTeamContext } from "@/contexts/TeamContext";

export type EntryType = "income" | "expense";

export interface RevenueEntry {
  id: string;
  type: EntryType;
  locationId: string;
  machineType?: string | undefined;
  date: Date;
  amount: number;
  category?: string | undefined;
  notes: string;
  receiptUrl?: string | undefined;
  servicePeriodStart?: Date | undefined;
  servicePeriodEnd?: Date | undefined;
}

export function useRevenueEntries() {
  const { user } = useAuth();
  const { effectiveUserId } = useTeamContext();
  const queryKey = ["revenue-entries", effectiveUserId || user?.id] as const;
  const { data, isLoaded, setData: setEntries, refetch: fetchEntries } = useCachedData<RevenueEntry[]>(
    queryKey,
    async () => {
      // RLS handles access control - owners see own data, team members see owner data via has_team_permission()
      const { data, error } = await supabase
        .from("revenue_entries")
        .select("*")
        .order("date", { ascending: false });

      if (error) throw error;

      return (data || []).map(e => ({
        id: e.id,
        type: e.type as EntryType,
        locationId: e.location_id || "",
        machineType: e.machine_type || undefined,
        date: new Date(e.date),
        amount: Number(e.amount) || 0,
        category: e.category || undefined,
        notes: e.notes || "",
        receiptUrl: e.receipt_url || undefined,
        servicePeriodStart: e.service_period_start ? new Date(e.service_period_start) : undefined,
        servicePeriodEnd: e.service_period_end ? new Date(e.service_period_end) : undefined,
      }));
    },
    !!user,
    (error) => {
      console.error("Error fetching revenue entries:", error);
      toast({ title: "Error", description: "Failed to load revenue entries.", variant: "destructive" });
    },
  );
  const entries = data ?? [];

  const addEntry = async (entry: Omit<RevenueEntry, "id">) => {
    if (!user || !effectiveUserId) return null;

    try {
      const { data, error } = await supabase
        .from("revenue_entries")
        .insert({
          user_id: effectiveUserId,
          created_by_user_id: user.id,
          type: entry.type,
          location_id: entry.locationId || null,
          machine_type: entry.machineType || null,
          date: entry.date.toISOString(),
          amount: entry.amount,
          category: entry.category || null,
          notes: entry.notes,
          receipt_url: entry.receiptUrl || null,
          service_period_start: entry.servicePeriodStart ? entry.servicePeriodStart.toISOString().slice(0, 10) : null,
          service_period_end: entry.servicePeriodEnd ? entry.servicePeriodEnd.toISOString().slice(0, 10) : null,
        })
        .select()
        .single();

      if (error) throw error;

      const newEntry: RevenueEntry = {
        id: data.id,
        type: data.type as EntryType,
        locationId: data.location_id || "",
        machineType: data.machine_type || undefined,
        date: new Date(data.date),
        amount: Number(data.amount) || 0,
        category: data.category || undefined,
        notes: data.notes || "",
        receiptUrl: data.receipt_url || undefined,
        servicePeriodStart: data.service_period_start ? new Date(data.service_period_start) : undefined,
        servicePeriodEnd: data.service_period_end ? new Date(data.service_period_end) : undefined,
      };

      setEntries(prev => [newEntry, ...prev]);
      return newEntry;
    } catch (error: any) {
      console.error("Error adding entry:", error);
      toast({
        title: "Error",
        description: "Failed to add entry.",
        variant: "destructive",
      });
      return null;
    }
  };

  const deleteEntry = async (id: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from("revenue_entries")
        .delete()
        .eq("id", id);

      if (error) throw error;

      setEntries(prev => prev.filter(e => e.id !== id));
    } catch (error: any) {
      console.error("Error deleting entry:", error);
      toast({
        title: "Error",
        description: "Failed to delete entry.",
        variant: "destructive",
      });
    }
  };

  const updateEntry = async (id: string, updates: Partial<Omit<RevenueEntry, "id">>) => {
    if (!user) return null;

    try {
      const { data, error } = await supabase
        .from("revenue_entries")
        .update(defined({
          type: updates.type,
          location_id: updates.locationId !== undefined ? (updates.locationId || null) : undefined,
          machine_type: updates.machineType !== undefined ? (updates.machineType || null) : undefined,
          date: updates.date ? updates.date.toISOString() : undefined,
          amount: updates.amount,
          category: updates.category !== undefined ? (updates.category || null) : undefined,
          notes: updates.notes !== undefined ? updates.notes : undefined,
          receipt_url: updates.receiptUrl !== undefined ? (updates.receiptUrl || null) : undefined,
          service_period_start: updates.servicePeriodStart !== undefined ? (updates.servicePeriodStart ? updates.servicePeriodStart.toISOString().slice(0, 10) : null) : undefined,
          service_period_end: updates.servicePeriodEnd !== undefined ? (updates.servicePeriodEnd ? updates.servicePeriodEnd.toISOString().slice(0, 10) : null) : undefined,
        }))
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;

      const updatedEntry: RevenueEntry = {
        id: data.id,
        type: data.type as EntryType,
        locationId: data.location_id || "",
        machineType: data.machine_type || undefined,
        date: new Date(data.date),
        amount: Number(data.amount) || 0,
        category: data.category || undefined,
        notes: data.notes || "",
        receiptUrl: data.receipt_url || undefined,
        servicePeriodStart: data.service_period_start ? new Date(data.service_period_start) : undefined,
        servicePeriodEnd: data.service_period_end ? new Date(data.service_period_end) : undefined,
      };

      setEntries(prev => prev.map(e => e.id === id ? updatedEntry : e));
      return updatedEntry;
    } catch (error: any) {
      console.error("Error updating entry:", error);
      toast({
        title: "Error",
        description: "Failed to update entry.",
        variant: "destructive",
      });
      return null;
    }
  };

  const addExpense = async (
    locationId: string,
    amount: number,
    category: string,
    notes: string,
    date: Date = new Date(),
    receiptUrl?: string | undefined
  ) => {
    return addEntry({
      type: "expense",
      locationId,
      amount,
      category,
      notes,
      date,
      receiptUrl,
    });
  };
  const addIncome = async (
    locationId: string,
    amount: number,
    notes: string,
    date: Date = new Date(),
    machineType?: string | undefined
  ) => {
    return addEntry({
      type: "income",
      locationId,
      amount,
      notes,
      date,
      machineType,
    });
  };

  return {
    entries,
    isLoaded,
    addEntry,
    updateEntry,
    deleteEntry,
    addExpense,
    addIncome,
    refetch: fetchEntries,
  };
}

// Standalone function to add expense without hook (for use in components that don't need full state)
export async function addRevenueExpense(
  userId: string,
  locationId: string,
  amount: number,
  category: string,
  notes: string,
  date: Date = new Date()
) {
  const { data, error } = await supabase
    .from("revenue_entries")
    .insert({
      user_id: userId,
      type: "expense",
      location_id: locationId || null,
      amount,
      category,
      notes,
      date: date.toISOString(),
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}
