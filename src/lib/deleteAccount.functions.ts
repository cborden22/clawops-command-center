import { createServerFn } from "@tanstack/react-start";
import { adminClient, callerFromRequest } from "./server-backend.server";

// Tables owned by a user that must be cleared before the auth user is removed.
const USER_TABLES = [
  "revenue_entries",
  "mileage_entries",
  "inventory_items",
  "location_machines",
  "locations",
  "leads",
  "routes",
  "vehicles",
  "warehouses",
  "calendar_tasks",
  "machine_types",
  "profiles",
];

/** Deletes the signed-in user's own data and account. The user id comes from the verified session only. */
export const deleteAccount = createServerFn({ method: "POST" }).handler(async (): Promise<{ success: true }> => {
  const admin = adminClient();
  const user = await callerFromRequest(admin);
  if (!user) throw new Error("Invalid session");

  const userId = user.id;
  for (const table of USER_TABLES) {
    const { error } = await admin.from(table).delete().eq("user_id", userId);
    if (error) console.log(`delete-account: skip ${table}: ${error.message}`);
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
  if (deleteError) throw new Error(deleteError.message);

  return { success: true };
});
