import { MutedText } from "@/components/ui/Typography"; /** Body of the dashboard `loading.tsx` files: centred spinner with a message. */
export function RouteLoadingState({ message }: Readonly<{ message: string }>) {
  return (
    <div
      role="status"
      className="bg-surface-muted flex h-full min-h-0 w-full flex-1 items-center justify-center"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="border-primary h-8 w-8 animate-spin rounded-full border-4 border-t-transparent" />
        <MutedText as="p" className="text-xs">
          {message}
        </MutedText>
      </div>
    </div>
  );
}
