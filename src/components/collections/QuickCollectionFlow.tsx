import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Check, Loader2, LocateFixed, Search, Layers } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToastAction } from "@/components/ui/toast";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useLocations, type Location, type MachineType } from "@/hooks/useLocationsDB";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency, cn } from "@/lib/utils";
import { coinsToDollars, saveCollections, undoSavedCollections } from "@/lib/collectionSave";

type Step = "location" | "machine" | "coins" | "prizes" | "saved";
const LUMP = "__lump__";

interface Props {
  onDone: () => void;
  onExpense: () => void;
}

function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

const machineName = (m: MachineType) => m.customLabel || m.label;

export function QuickCollectionFlow({ onDone, onExpense }: Props) {
  const { user } = useAuth();
  const { locations } = useLocations();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<Step>("location");
  const [search, setSearch] = useState("");
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [location, setLocation] = useState<Location | null>(null);
  const [machineId, setMachineId] = useState<string | null>(null);
  const [coins, setCoins] = useState("");
  const [prizes, setPrizes] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<string[]>([]);
  const [lastDates, setLastDates] = useState<Record<string, string>>({});
  const inputRef = useRef<HTMLInputElement>(null);

  const machines = useMemo(() => (location?.machines || []).filter((m) => m.id), [location]);
  const machine = machines.find((m) => m.id === machineId) || null;
  const skipMachine = machines.length <= 1;

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    const active = locations.filter((l) => l.isActive && (!q || l.name.toLowerCase().includes(q) || (l.address || "").toLowerCase().includes(q)));
    if (here) {
      const d = (l: Location) => (l.latitude != null && l.longitude != null ? distanceKm(here, { lat: Number(l.latitude), lng: Number(l.longitude) }) : Infinity);
      return [...active].sort((a, b) => d(a) - d(b));
    }
    return [...active].sort((a, b) => (b.lastCollectionDate || "").localeCompare(a.lastCollectionDate || ""));
  }, [locations, search, here]);

  useEffect(() => {
    if (!location) return;
    const ids = machines.map((m) => m.id!);
    if (!ids.length) return;
    supabase
      .from("machine_collections")
      .select("machine_id, collection_date")
      .in("machine_id", ids)
      .order("collection_date", { ascending: false })
      .limit(200)
      .then(({ data }) => {
        const map: Record<string, string> = {};
        (data || []).forEach((r) => { if (!map[r.machine_id]) map[r.machine_id] = r.collection_date; });
        setLastDates(map);
      });
  }, [location, machines]);

  useEffect(() => {
    if (step === "coins" || step === "prizes") inputRef.current?.focus();
  }, [step]);

  const nearMe = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setHere({ lat: p.coords.latitude, lng: p.coords.longitude }); setLocating(false); },
      () => { setLocating(false); toast({ title: "Location unavailable", description: "Allow location access to sort by distance." }); },
      { timeout: 8000, maximumAge: 60000 },
    );
  };

  const pickLocation = (l: Location) => {
    setLocation(l);
    setDone([]);
    const ms = (l.machines || []).filter((m) => m.id);
    if (ms.length <= 1) { setMachineId(ms[0]?.id || LUMP); setStep("coins"); }
    else setStep("machine");
  };

  const pickMachine = (id: string) => { setMachineId(id); setCoins(""); setPrizes(""); setStep("coins"); };

  const back = () => {
    if (step === "machine") setStep("location");
    else if (step === "coins") setStep(skipMachine ? "location" : "machine");
    else if (step === "prizes") setStep("coins");
  };

  const coinCount = parseInt(coins, 10) || 0;
  const prizeCount = parseInt(prizes, 10) || 0;
  const dollars = coinsToDollars(coinCount);
  const cost = machine?.costPerPlay;
  const plays = cost ? Math.floor(dollars / cost) : 0;

  const save = async () => {
    if (!user || !location || !machineId) return;
    setSaving(true);
    try {
      const result = await saveCollections({
        userId: user.id,
        locationId: location.id,
        locationName: location.name,
        collections: [{ machineId: machineId === LUMP ? undefined : machineId, coinsInserted: coinCount, prizesWon: prizeCount }],
      });
      queryClient.invalidateQueries({ queryKey: ["revenue-entries"] });
      queryClient.invalidateQueries({ queryKey: ["locations"] });
      const locId = location.id;
      toast({
        title: result.queued ? "Saved offline" : "Collection saved",
        description: result.queued ? "It will sync when you're back online." : `${formatCurrency(result.total, { cents: true })} at ${location.name}`,
        action: result.queued ? undefined : (
          <ToastAction altText="Undo" onClick={async () => {
            await undoSavedCollections(result, locId);
            queryClient.invalidateQueries({ queryKey: ["revenue-entries"] });
            queryClient.invalidateQueries({ queryKey: ["locations"] });
            toast({ title: "Collection removed" });
          }}>Undo</ToastAction>
        ),
      });
      setDone((d) => [...d, machineId]);
      setStep("saved");
    } catch (e) {
      console.error(e);
      toast({ title: "Couldn't save collection", description: "Please try again.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const steps: { key: Step; label: string }[] = [
    { key: "location", label: "Location" },
    ...(skipMachine && location ? [] : [{ key: "machine" as Step, label: "Machine" }]),
    { key: "coins", label: "Coins" },
    { key: "prizes", label: "Prizes" },
  ];

  return (
    <div className="flex flex-col gap-4">
      {step !== "saved" && (
        <div className="flex items-center gap-2 min-h-[44px]">
          {step !== "location" ? (
            <Button variant="ghost" size="sm" className="h-11 px-2 -ml-2" onClick={back}>
              <ChevronLeft className="h-5 w-5" /> Back
            </Button>
          ) : null}
          <nav aria-label="Steps" className="flex items-center gap-1 text-[13px] text-muted-foreground overflow-hidden">
            {steps.map((s, i) => (
              <span key={s.key} className="flex items-center gap-1 whitespace-nowrap">
                {i > 0 && <ChevronRight className="h-3 w-3" />}
                <span className={cn(s.key === step && "text-foreground font-semibold")}>{s.label}</span>
              </span>
            ))}
          </nav>
        </div>
      )}

      {step === "location" && (
        <>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.stopPropagation()} placeholder="Search locations" className="h-12 pl-9" aria-label="Search locations" />
            </div>
            {"geolocation" in navigator && (
              <Button variant={here ? "secondary" : "outline"} className="h-12" onClick={nearMe} disabled={locating}>
                {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
                Near me
              </Button>
            )}
          </div>
          <ul className="flex flex-col divide-y rounded-xl border">
            {list.map((l) => (
              <li key={l.id}>
                <button type="button" onClick={() => pickLocation(l)} className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between text-left active:bg-muted/60 hover:bg-muted/40">
                  <span className="min-w-0">
                    <span className="block text-[15px] font-medium truncate">{l.name}</span>
                    <span className="block text-[13px] text-muted-foreground truncate">
                      {l.machines.length} machine{l.machines.length === 1 ? "" : "s"}
                      {l.lastCollectionDate ? ` · Collected ${format(new Date(l.lastCollectionDate), "MMM d")}` : ""}
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="p-4 text-[13px] text-muted-foreground">No active locations found.</li>}
          </ul>
          <button type="button" onClick={onExpense} className="self-center text-[13px] text-primary underline-offset-4 hover:underline min-h-[44px]">
            Log an expense instead
          </button>
        </>
      )}

      {step === "machine" && location && (
        <>
          <p className="text-[17px] font-semibold">{location.name}</p>
          <ul className="flex flex-col divide-y rounded-xl border">
            {machines.map((m) => {
              const isDone = done.includes(m.id!);
              return (
                <li key={m.id}>
                  <button type="button" onClick={() => pickMachine(m.id!)} className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between text-left active:bg-muted/60 hover:bg-muted/40">
                    <span className="min-w-0">
                      <span className="block text-[15px] font-medium truncate">
                        {machineName(m)}{m.unitCode ? <span className="text-muted-foreground font-normal"> · {m.unitCode}</span> : null}
                      </span>
                      <span className="block text-[13px] text-muted-foreground truncate">
                        {m.type}{lastDates[m.id!] ? ` · Last ${format(new Date(lastDates[m.id!] ?? ""), "MMM d")}` : " · No collections yet"}
                      </span>
                    </span>
                    {isDone ? (
                      <span className="flex items-center gap-1 text-[12px] text-success font-medium shrink-0"><Check className="h-4 w-4" /> Done</span>
                    ) : <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />}
                  </button>
                </li>
              );
            })}
            <li>
              <button type="button" onClick={() => pickMachine(LUMP)} className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left active:bg-muted/60 hover:bg-muted/40">
                <Layers className="h-4 w-4 text-muted-foreground" />
                <span className="text-[15px]">All machines / lump sum</span>
              </button>
            </li>
          </ul>
        </>
      )}

      {(step === "coins" || step === "prizes") && location && (
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-[17px] font-semibold">{location.name}</p>
            <p className="text-[13px] text-muted-foreground">{machine ? machineName(machine) : "All machines / lump sum"}</p>
          </div>
          {step === "coins" ? (
            <>
              <label htmlFor="qc-coins" className="text-[15px] font-medium">Coins collected</label>
              <Input id="qc-coins" ref={inputRef} autoFocus inputMode="numeric" pattern="[0-9]*" value={coins}
                onFocus={(e) => e.target.select()} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter" && coinCount > 0) setStep("prizes"); }}
                onChange={(e) => setCoins(e.target.value.replace(/\D/g, ""))} placeholder="0"
                className="h-16 text-4xl text-center tabular-nums font-semibold" />
              <p className="text-center text-[15px] text-muted-foreground tabular-nums" aria-live="polite">= {formatCurrency(dollars, { cents: true })}</p>
              <Button className="h-12 text-base" disabled={coinCount <= 0} onClick={() => setStep("prizes")}>Next</Button>
            </>
          ) : (
            <>
              <label htmlFor="qc-prizes" className="text-[15px] font-medium">Prizes won</label>
              <Input id="qc-prizes" ref={inputRef} autoFocus inputMode="numeric" pattern="[0-9]*" value={prizes}
                onFocus={(e) => e.target.select()} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") save(); }}
                onChange={(e) => setPrizes(e.target.value.replace(/\D/g, ""))} placeholder="0"
                className="h-16 text-4xl text-center tabular-nums font-semibold" />
              <p className="text-center text-[13px] text-muted-foreground tabular-nums" aria-live="polite">
                {formatCurrency(dollars, { cents: true })} collected
                {cost && plays > 0 ? ` · ${plays} plays at ${formatCurrency(cost, { cents: true })}` : ""}
                {cost && plays > 0 && prizeCount > 0 ? ` · 1 win per ${(plays / prizeCount).toFixed(1)} plays` : ""}
              </p>
              <Button className="h-12 text-base" onClick={save} disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save collection
              </Button>
            </>
          )}
        </div>
      )}

      {step === "saved" && location && (
        <div className="flex flex-col items-center gap-4 py-6 text-center">
          <div className="h-12 w-12 rounded-full bg-success/10 flex items-center justify-center"><Check className="h-6 w-6 text-success" /></div>
          <div>
            <p className="text-[17px] font-semibold">Collection saved</p>
            <p className="text-[13px] text-muted-foreground">{location.name}</p>
          </div>
          <div className="flex flex-col gap-2 w-full">
            {!skipMachine && machineId !== LUMP && (
              <Button className="h-12 text-base" onClick={() => { setMachineId(null); setStep("machine"); }}>Next machine</Button>
            )}
            <Button variant={!skipMachine && machineId !== LUMP ? "outline" : "default"} className="h-12 text-base" onClick={onDone}>Done</Button>
          </div>
        </div>
      )}
    </div>
  );
}
