import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useSyncedTab } from "@/hooks/useSyncedTab";
import { InventoryTrackerComponent } from "@/components/InventoryTrackerComponent";
import { StorageLocationView } from "@/components/inventory/StorageLocationView";
import { WarehouseManager } from "@/components/settings/WarehouseManager";
import { useInventory } from "@/hooks/useInventoryDB";
import { useMobileRefresh } from "@/contexts/MobileRefreshContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Package, MapPin, Warehouse, Plus, MoreHorizontal } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";

const INVENTORY_TABS = ["inventory", "storage", "warehouses"] as const;

const InventoryTracker = () => {
  const [activeTab, setActiveTab] = useSyncedTab("inventory", INVENTORY_TABS);
  const { refetch } = useInventory();
  const [addOpen, setAddOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const isMobile = useIsMobile();
  const { registerRefresh, unregisterRefresh } = useMobileRefresh();

  // Register mobile refresh callback
  useEffect(() => {
    if (isMobile) {
      registerRefresh("inventory", refetch);
      return () => unregisterRefresh("inventory");
    }
    return undefined;
  }, [isMobile, registerRefresh, unregisterRefresh, refetch]);

  return (
    <div className="space-y-6">
        <PageHeader
          title="Inventory"
          actions={activeTab === "inventory" ? (
            <div className="flex items-center gap-2">
              <Button className="h-11" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4 mr-1.5" />Add item</Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon" className="h-11 w-11" aria-label="More inventory actions"><MoreHorizontal className="h-4 w-4" /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setBulkOpen(true)}>Bulk add items</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : undefined}
        />
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList>
            <TabsTrigger value="inventory" className="gap-1.5">
              <Package className="h-4 w-4" />
              <span>Items</span>
            </TabsTrigger>
            <TabsTrigger value="storage" className="gap-1.5">
              <MapPin className="h-4 w-4" />
              <span>Where is it</span>
            </TabsTrigger>
            <TabsTrigger value="warehouses" className="gap-1.5">
              <Warehouse className="h-4 w-4" />
              <span>Storage</span>
            </TabsTrigger>
          </TabsList>
          <TabsContent value="inventory">
            <InventoryTrackerComponent addOpen={addOpen} onAddOpenChange={setAddOpen} bulkOpen={bulkOpen} onBulkOpenChange={setBulkOpen} />
          </TabsContent>
          <TabsContent value="storage">
            <StorageLocationView />
          </TabsContent>
          <TabsContent value="warehouses">
            <WarehouseManager />
          </TabsContent>
        </Tabs>
    </div>
  );
};

export default InventoryTracker;
