import { Toaster } from "sonner";
import { QueryProvider } from "./QueryProvider";

/** App-wide providers mounted by the root layout. */
export function Providers({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <QueryProvider>
      {children}
      {/* Required for toast() notifications (approvals, simulations) */}
      <Toaster position="top-right" richColors />
    </QueryProvider>
  );
}
