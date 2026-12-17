import { supabase } from "@/integrations/supabase/client";
import { enqueue, isOffline } from "@/lib/offlineQueue";

/** One coin is a quarter. Shared by route runs and Quick Add so both produce identical records. */
export const COIN_VALUE = 0.25;

export function coinsToDollars(coins: number): number {
  return Math.max(0, Math.floor(coins || 0)) * COIN_VALUE;
}

export interface CollectionInput {
  /** Omit for a lump-sum collection that is not tracked per machine. */
  machineId?: string | undefined;
  coinsInserted: number;
  prizesWon: number;
  bagLabel?: string | undefined;
}

export interface SaveCollectionsParams {
  userId: string;
  locationId?: string | undefined;
  locationName: string;
  collections: CollectionInput[];
  notes?: string | undefined;
  spreadRevenue?: boolean | undefined;
  servicePeriodStart?: string | undefined;
  servicePeriodEnd?: string | undefined;
}

export interface SaveCollectionsResult {
  queued: boolean;
  total: number;
  collectionIds: string[];
  revenueEntryId?: string | undefined;
  previousLastCollectionDate?: string | null | undefined;
}

/** Total revenue counted for a stop: coins from every collection with activity. */
export function collectionsTotal(collections: CollectionInput[]): number {
  return collections
    .filter((c) => c.coinsInserted > 0 || c.prizesWon > 0)
    .reduce((sum, c) => sum + coinsToDollars(c.coinsInserted), 0);
}

function revenuePayload(p: SaveCollectionsParams, total: number, now: string) {
  return {
    user_id: p.userId,
    location_id: p.locationId!,
    amount: total,
    date: now,
    type: "income",
    category: "Collections",
    notes: p.notes || `Route collection at ${p.locationName}`,
    service_period_start: p.spreadRevenue && p.servicePeriodStart ? p.servicePeriodStart : null,
    service_period_end: p.spreadRevenue && p.servicePeriodEnd ? p.servicePeriodEnd : null,
  };
}

/**
 * Writes machine collection rows, the location's income entry and its last collection date.
 * Offline, every write goes to the durable offline queue instead.
 */
export async function saveCollections(p: SaveCollectionsParams): Promise<SaveCollectionsResult> {
  const now = new Date().toISOString();
  const active = p.collections.filter((c) => c.coinsInserted > 0 || c.prizesWon > 0);
  const total = collectionsTotal(active);

  if (isOffline()) {
    for (const c of active) {
      if (!c.machineId) continue;
      await enqueue({
        kind: "insert",
        table: "machine_collections",
        payload: {
          user_id: p.userId,
          location_id: p.locationId!,
          machine_id: c.machineId,
          collection_date: now,
          coins_inserted: c.coinsInserted,
          prizes_won: c.prizesWon,
          bag_label: c.bagLabel || null,
        },
        label: `Collection at ${p.locationName}`,
      });
    }
    if (total > 0 && p.locationId) {
      await enqueue({ kind: "insert", table: "revenue_entries", payload: revenuePayload(p, total, now), label: `Revenue for ${p.locationName}` });
      await enqueue({ kind: "update", table: "locations", payload: { last_collection_date: now }, match: { id: p.locationId }, label: "Last collection date" });
    }
    return { queued: true, total, collectionIds: [] };
  }

  const collectionIds: string[] = [];
  for (const c of active) {
    if (!c.machineId) continue;
    const { data, error } = await supabase
      .from("machine_collections")
      .insert({
        user_id: p.userId,
        location_id: p.locationId!,
        machine_id: c.machineId,
        collection_date: now,
        coins_inserted: c.coinsInserted,
        prizes_won: c.prizesWon,
        bag_label: c.bagLabel || null,
      })
      .select("id")
      .single();
    if (error) throw error;
    if (data) collectionIds.push(data.id);
  }

  let revenueEntryId: string | undefined;
  let previousLastCollectionDate: string | null | undefined;
  if (total > 0 && p.locationId) {
    const { data, error } = await supabase.from("revenue_entries").insert(revenuePayload(p, total, now)).select("id").single();
    if (error) throw error;
    revenueEntryId = data?.id;
    const { data: loc } = await supabase.from("locations").select("last_collection_date").eq("id", p.locationId).maybeSingle();
    previousLastCollectionDate = loc?.last_collection_date ?? null;
    await supabase.from("locations").update({ last_collection_date: now }).eq("id", p.locationId);
  }

  return { queued: false, total, collectionIds, revenueEntryId, previousLastCollectionDate };
}

/** Reverses an online save (used by Undo). */
export async function undoSavedCollections(result: SaveCollectionsResult, locationId?: string | undefined) {
  if (result.collectionIds.length) await supabase.from("machine_collections").delete().in("id", result.collectionIds);
  if (result.revenueEntryId) await supabase.from("revenue_entries").delete().eq("id", result.revenueEntryId);
  if (locationId && result.previousLastCollectionDate !== undefined) {
    await supabase.from("locations").update({ last_collection_date: result.previousLastCollectionDate }).eq("id", locationId);
  }
}
