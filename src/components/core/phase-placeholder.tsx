import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface PhasePlaceholderProps {
  title: string;
  description: string;
  phase: string;
  scopeSummary: string;
}

export function PhasePlaceholder({
  title,
  description,
  phase,
  scopeSummary,
}: PhasePlaceholderProps) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <Badge variant="outline">{phase}</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Módulo pendiente de implementación
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          {scopeSummary}
        </CardContent>
      </Card>
    </div>
  );
}
