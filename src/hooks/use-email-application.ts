import { useEffect, useRef } from "react";
import { findApplication } from "@/lib/application-link";
import { toast } from "@/lib/swal";

/** Consume each email target once, only after the existing authorized list has loaded. */
export function useEmailApplication<T>(target: string | undefined, ready: boolean, rows: T[], recordNumber: (row: T) => string, open: (row: T, number: string) => void) {
  const handled = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!target) { handled.current = undefined; return; }
    if (!ready || handled.current === target) return;
    handled.current = target;
    const row = findApplication(rows, target, recordNumber);
    if (row) open(row, target);
    else toast.info("This application is not available in your current worklist. It may have moved to another approval level or you may not have access.");
  }, [target, ready, rows, recordNumber, open]);
}
