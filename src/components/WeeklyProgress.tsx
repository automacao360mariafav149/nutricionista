interface WeeklyProgressProps {
  data: {
    day: string;
    value: number;
  }[];
}

export function WeeklyProgress({ data }: WeeklyProgressProps) {
  const maxValue = Math.max(...data.map(d => d.value));

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">Progresso Semanal</h2>
      <div className="text-lg text-muted-foreground mb-6">Calorias</div>
      
      <div className="flex items-end justify-between h-32 space-x-2">
        {data.map((item, index) => {
          const height = (item.value / maxValue) * 100;
          
          return (
            <div key={item.day} className="flex flex-col items-center space-y-2 flex-1">
              <div 
                className="w-full bg-chart-1 rounded-t-sm transition-all duration-300 hover:bg-chart-2"
                style={{ height: `${height}%` }}
              />
              <span className="text-sm text-muted-foreground">
                {item.day}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}