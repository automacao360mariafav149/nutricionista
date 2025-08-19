import { useState } from "react";
import { Target, Plus, Droplets, Zap, Activity, Calendar as CalendarIcon, CheckCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { getCurrentDateInTimezone } from "@/lib/timezone";

interface Goal {
  id: number;
  type: "water" | "weight" | "calories" | "exercise";
  name: string;
  target: number;
  unit: string;
  deadline: Date;
  createdAt: Date;
}

const goalTypes = [
  { 
    id: "water", 
    name: "Água", 
    icon: Droplets, 
    color: "text-water-blue",
    unit: "L",
    defaultTarget: 3,
    description: "Meta diária de consumo de água"
  },
  { 
    id: "weight", 
    name: "Peso", 
    icon: Target, 
    color: "text-chart-2",
    unit: "kg",
    defaultTarget: 65,
    description: "Meta de peso a ser alcançada"
  },
  { 
    id: "calories", 
    name: "Calorias", 
    icon: Zap, 
    color: "text-chart-1",
    unit: "kcal",
    defaultTarget: 2000,
    description: "Meta de ingestão calórica"
  },
  { 
    id: "exercise", 
    name: "Exercício", 
    icon: Activity, 
    color: "text-chart-3",
    unit: "kcal",
    defaultTarget: 500,
    description: "Meta de calorias queimadas"
  }
];

export function SetGoals() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<string>("");
  const [target, setTarget] = useState("");
  const [deadline, setDeadline] = useState<Date>();

  const handleCreateGoal = () => {
    if (!selectedType || !target || !deadline) return;

    const goalType = goalTypes.find(g => g.id === selectedType);
    if (!goalType) return;

    const newGoal: Goal = {
      id: Date.now(),
      type: selectedType as "water" | "weight" | "calories" | "exercise",
      name: `${goalType.name}: ${target} ${goalType.unit}`,
      target: parseFloat(target),
      unit: goalType.unit,
      deadline: deadline,
      createdAt: new Date()
    };

    setGoals([...goals, newGoal]);
    setSelectedType("");
    setTarget("");
    setDeadline(undefined);
    setIsOpen(false);
  };

  const getDefaultDeadline = (type: string) => {
    if (type === "water") {
      // Água é sempre para hoje
      return new Date();
    }
    // Outras metas padrão para 30 dias
    const date = new Date();
    date.setDate(date.getDate() + 30);
    return date;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-foreground">Definir Metas</h2>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="h-8 w-8 p-0">
              <Plus className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Nova Meta</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Tipo de Meta</Label>
                <Select value={selectedType} onValueChange={setSelectedType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    {goalTypes.map((type) => {
                      const IconComponent = type.icon;
                      return (
                        <SelectItem key={type.id} value={type.id}>
                          <div className="flex items-center space-x-2">
                            <IconComponent className={`h-4 w-4 ${type.color}`} />
                            <span>{type.name}</span>
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              {selectedType && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="target">
                      Meta ({goalTypes.find(g => g.id === selectedType)?.unit})
                    </Label>
                    <Input
                      id="target"
                      type="number"
                      placeholder={`Ex: ${goalTypes.find(g => g.id === selectedType)?.defaultTarget}`}
                      value={target}
                      onChange={(e) => setTarget(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>
                      Prazo {selectedType === "water" && "(Água é sempre diária)"}
                    </Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !deadline && "text-muted-foreground"
                          )}
                          disabled={selectedType === "water"}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {deadline ? (
                            format(deadline, "dd 'de' MMMM", { locale: ptBR })
                          ) : (
                            <span>Selecione uma data</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={deadline}
                          onSelect={(date) => {
                            setDeadline(date || getDefaultDeadline(selectedType));
                          }}
                          disabled={(date) => date < new Date()}
                          initialFocus
                          className="pointer-events-auto"
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <Button onClick={handleCreateGoal} className="w-full">
                    Criar Meta
                  </Button>
                </>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Metas Ativas */}
      <div className="space-y-3">
        {goals.length === 0 ? (
          <div className="bg-card rounded-xl p-6 text-center">
            <p className="text-muted-foreground">Nenhuma meta definida ainda</p>
            <p className="text-sm text-muted-foreground mt-1">
              Clique no + para criar sua primeira meta
            </p>
          </div>
        ) : (
          goals.map((goal) => {
            const goalType = goalTypes.find(g => g.id === goal.type);
            const IconComponent = goalType?.icon || Target;
            const iconColor = goalType?.color || "text-muted-foreground";
            const isToday = goal.deadline.toDateString() === new Date(getCurrentDateInTimezone()).toDateString();
            
            return (
              <div key={goal.id} className="bg-card rounded-xl p-4 space-y-3">
                <div className="flex items-center space-x-3">
                  <div className="p-2 rounded-lg bg-background">
                    <IconComponent className={`h-5 w-5 ${iconColor}`} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground">{goal.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {goalType?.description}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-2 text-muted-foreground">
                    <CalendarIcon className="h-4 w-4" />
                    <span>
                      {isToday ? "Hoje" : format(goal.deadline, "dd 'de' MMMM", { locale: ptBR })}
                    </span>
                  </div>
                  <span className="text-foreground font-medium">
                    {goal.target} {goal.unit}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}