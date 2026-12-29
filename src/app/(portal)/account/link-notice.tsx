"use client";

import { useEffect } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";

/** The result of connecting a provider. It leaves the address bar, so a reload drops it. */
export function LinkNotice({
  error,
  children,
}: {
  error: boolean;
  children: React.ReactNode;
}) {
  useEffect(() => {
    // Next only follows history changes once its own router effects have run
    const timer = setTimeout(() =>
      window.history.replaceState(null, "", window.location.pathname),
    );
    return () => clearTimeout(timer);
  }, []);
  return (
    <Alert variant={error ? "destructive" : "default"} className="mb-10">
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}
