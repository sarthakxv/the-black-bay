import { Card, CardContent } from "@/components/ui/card";

export function ErrorState({ title = "Upstream unavailable", message }: { title?: string; message?: string }) {
  return (
    <Card>
      <CardContent className="p-8 text-center">
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {message ?? "The Pirate Bay API could not be reached. Try again shortly."}
        </p>
      </CardContent>
    </Card>
  );
}
