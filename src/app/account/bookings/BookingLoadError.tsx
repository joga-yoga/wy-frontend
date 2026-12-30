import { Button } from "@/components/ui/button";

export function BookingLoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="space-y-4 px-4 py-10 text-center">
      <p role="alert" className="text-sm text-gray-600">
        {message}
      </p>
      <Button variant="outline" size="action" onClick={onRetry}>
        Spróbuj ponownie
      </Button>
    </div>
  );
}
