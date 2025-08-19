import { Progress } from "@/components/ui/progress";

interface CalorieProgressProps {
  current: number;
  target: number;
}

export function CalorieProgress({ current, target }: CalorieProgressProps) {
  const percentage = Math.min((current / target) * 100, 100);

  return (
    <div className="space-y-3">
      <h2 className="text-xl font-semibold text-foreground">Calorias</h2>
      <div className="flex justify-between items-center">
        <span className="text-lg text-muted-foreground">{current}</span>
        <span className="text-lg text-muted-foreground">/{target}</span>
      </div>
      <Progress 
        value={percentage} 
        className="h-3 bg-progress-bg" 
      />
    </div>
  );
}