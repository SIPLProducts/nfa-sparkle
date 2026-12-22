import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Live SAP dashboard counts using the signed-in user's active, assigned Custom Role. */
export const getDashboardCounts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { dashboardCountsForUser } = await import("@/lib/dashboard-counts.server");
    return dashboardCountsForUser(context);
  });
