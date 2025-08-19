import { useState, useEffect } from "react";
import { Target, Plus, ChevronDown, Trash2, CheckCircle2, Calendar, Droplets, Zap, Activity, CheckCircle, X, Clock, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format, differenceInDays, startOfDay, endOfDay, isAfter, isBefore } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { getCurrentDateInTimezone } from "@/lib/timezone";
import { toast } from "sonner";

interface Goal {
  id: string;
  descricao: string;
  tipo: string | null;
  valor_meta: string | null;
  data_limite: string | null;
  atingida: boolean | null;
  criado_em: string | null;
  usuario_id: string;
}

interface GoalProgress {
  current: number;
  target: number;
  percentage: number;
  status: 'on_track' | 'behind' | 'overdue' | 'completed';
  daysLeft: number;
}

const goalTypes = [
  { 
    id: "agua", 
    name: "Água", 
    icon: Droplets, 
    color: "text-water-blue",
    unit: "L",
    defaultTarget: 3,
    description: "Meta diária de consumo de água"
  },
  { 
    id: "peso", 
    name: "Peso", 
    icon: Target, 
    color: "text-chart-2",
    unit: "kg",
    defaultTarget: 65,
    description: "Meta de peso a ser alcançada"
  },
  { 
    id: "calorias", 
    name: "Calorias Consumo", 
    icon: Zap, 
    color: "text-chart-1",
    unit: "kcal",
    defaultTarget: 2000,
    description: "Meta de ingestão calórica diária"
  },
  { 
    id: "exercicio", 
    name: "Calorias Exercício", 
    icon: Activity, 
    color: "text-chart-3",
    unit: "kcal",
    defaultTarget: 500,
    description: "Meta de calorias queimadas"
  }
];

export function SetGoals() {
  const { user } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [goalProgress, setGoalProgress] = useState<Record<string, GoalProgress>>({});
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<string>("");
  const [target, setTarget] = useState("");
  const [deadline, setDeadline] = useState<Date>();
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (user) {
      fetchGoalsAndProgress();
    }
    
    // Listener para recarregar metas quando calorias são atualizadas
    const handleCaloriesUpdated = () => {
      if (user) {
        fetchGoalsAndProgress();
      }
    };
    
    window.addEventListener('caloriesUpdated', handleCaloriesUpdated);
    
    return () => {
      window.removeEventListener('caloriesUpdated', handleCaloriesUpdated);
    };
  }, [user]);

  const fetchGoalsAndProgress = async () => {
    try {
      setLoading(true);
      const goalsData = await fetchGoals();
      await calculateAllProgress(goalsData);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchGoals = async () => {
    const { data, error } = await supabase
      .from('metas')
      .select('*')
      .eq('usuario_id', user?.id)
      .order('criado_em', { ascending: false });

    if (error) throw error;
    setGoals(data || []);
    return data || [];
  };

  const calculateAllProgress = async (goalsData?: Goal[]) => {
    const progressData: Record<string, GoalProgress> = {};
    const goalsToProcess = goalsData || goals;
    
    for (const goal of goalsToProcess) {
      if (goal.tipo && goal.valor_meta && goal.data_limite) {
        const progress = await calculateGoalProgress(goal);
        progressData[goal.id] = progress;
      }
    }
    
    setGoalProgress(progressData);
  };

  const calculateGoalProgress = async (goal: Goal): Promise<GoalProgress> => {
    const targetValue = parseFloat(goal.valor_meta?.split(' ')[0] || '0');
    const deadline = new Date(goal.data_limite!);
    const today = new Date();
    const daysLeft = differenceInDays(deadline, today);
    
    let currentValue = 0;

    try {
      switch (goal.tipo) {
        case 'agua':
          // Para metas de água, considerar apenas o dia atual
          currentValue = await getWaterProgressToday();
          break;
        case 'calorias':
          // Para metas de calorias consumo, considerar apenas o dia atual
          currentValue = await getConsumedCaloriesToday();
          break;
        case 'exercicio':
          currentValue = await getExerciseCaloriesProgress(goal.criado_em!.split('T')[0], goal.data_limite!);
          break;
        case 'peso':
          currentValue = await getWeightProgress();
          break;
        default:
          currentValue = 0;
      }
    } catch (error) {
      console.error(`Erro ao calcular progresso para meta ${goal.tipo}:`, error);
      currentValue = 0;
    }

    const percentage = Math.min((currentValue / targetValue) * 100, 100);
    
    let status: GoalProgress['status'] = 'on_track';
    if (goal.atingida) {
      status = 'completed';
    } else if (['agua', 'calorias'].includes(goal.tipo || '')) {
      // Metas diárias nunca ficam atrasadas, apenas em andamento ou concluídas
      status = percentage >= 100 ? 'completed' : 'on_track';
    } else if (daysLeft < 0) {
      // Apenas metas que realmente passaram do prazo são "overdue"
      status = 'overdue';
    } else {
      // Metas dentro do prazo são sempre "on_track", independente do progresso
      status = 'on_track';
    }

    return {
      current: currentValue,
      target: targetValue,
      percentage,
      status,
      daysLeft
    };
  };

  const getWaterProgress = async (startDate: string, endDate: string) => {
    try {
      // Usar RPC com cast de tipo para contornar limitação do TypeScript
      const { data: waterTotal, error } = await (supabase as any).rpc('get_water_total', {
        p_user_id: user?.id,
        p_date: startDate
      });
      
      if (error) {
        console.error('RPC error:', error);
        return 0;
      }
      
      const totalMl = typeof waterTotal === 'number' ? waterTotal : 0;
      return totalMl / 1000; // Converter para litros
    } catch (error) {
      console.error('Erro ao buscar dados de água:', error);
      return 0;
    }
  };

  const getWaterProgressToday = async () => {
    try {
      const today = getCurrentDateInTimezone();
      // Usar RPC com cast de tipo para contornar limitação do TypeScript
      const { data: waterTotal, error } = await (supabase as any).rpc('get_water_total', {
        p_user_id: user?.id,
        p_date: today
      });
      
      if (error) {
        console.error('RPC error:', error);
        return 0;
      }
      
      const totalMl = typeof waterTotal === 'number' ? waterTotal : 0;
      return totalMl / 1000; // Converter para litros
    } catch (error) {
      console.error('Erro ao buscar dados de água:', error);
      return 0;
    }
  };

  const getConsumedCaloriesToday = async () => {
    const today = getCurrentDateInTimezone();
    const { data, error } = await supabase
      .from('saldo_calorico')
      .select('calorias_consumidas')
      .eq('usuario_id', user?.id)
      .eq('data', today);

    if (error) throw error;
    
    return data?.reduce((sum, record) => sum + (record.calorias_consumidas || 0), 0) || 0;
  };

  const getExerciseCaloriesProgress = async (startDate: string, endDate: string) => {
    const { data, error } = await supabase
      .from('exercicios')
      .select('calorias_gastas, criado_em')
      .eq('usuario_id', user?.id)
      .gte('criado_em', startDate)
      .lte('criado_em', endDate + 'T23:59:59');

    if (error) throw error;
    
    return data?.reduce((sum, record) => sum + (record.calorias_gastas || 0), 0) || 0;
  };

  const getConsumedCaloriesProgress = async (startDate: string, endDate: string) => {
    const { data, error } = await supabase
      .from('saldo_calorico')
      .select('calorias_consumidas, data')
      .eq('usuario_id', user?.id)
      .gte('data', startDate)
      .lte('data', endDate);

    if (error) throw error;
    
    return data?.reduce((sum, record) => sum + (record.calorias_consumidas || 0), 0) || 0;
  };

  const getWeightProgress = async () => {
    const { data, error } = await supabase
      .from('analise_corporal')
      .select('peso')
      .eq('usuario_id', user?.id)
      .order('criado_em', { ascending: false })
      .limit(1);

    if (error) throw error;
    
    return data?.[0]?.peso || 0;
  };

  const handleCreateGoal = async () => {
    if (!user) {
      toast.error('Você precisa estar logado para criar metas');
      return;
    }

    // Para metas diárias (água e calorias), definir deadline como hoje
    const isDailyGoal = ['agua', 'calorias'].includes(selectedType);
    const finalDeadline = isDailyGoal ? new Date() : deadline;

    if (!selectedType || !target || (!finalDeadline && !isDailyGoal) || !description.trim()) {
      toast.error('Preencha todos os campos');
      return;
    }

    try {
      const goalType = goalTypes.find(g => g.id === selectedType);
      if (!goalType) return;

      const newGoal = {
        descricao: description.trim(),
        tipo: selectedType,
        valor_meta: `${target} ${goalType.unit}`,
        data_limite: finalDeadline!.toISOString().split('T')[0],
        atingida: false,
        usuario_id: user.id
      };

      const { data, error } = await supabase
        .from('metas')
        .insert(newGoal)
        .select()
        .single();

      if (error) throw error;

      // Atualizar estado local com nova meta
      const updatedGoals = [data, ...goals];
      setGoals(updatedGoals);
      
      // Limpar formulário
      setSelectedType("");
      setTarget("");
      setDeadline(undefined);
      setDescription("");
      setIsOpen(false);
      
      toast.success('Meta criada com sucesso!');
      
      // Recalcular progresso com os dados atualizados
      await calculateAllProgress(updatedGoals);
    } catch (error) {
      console.error('Erro ao criar meta:', error);
      toast.error('Erro ao criar meta');
    }
  };

  const handleToggleGoal = async (goalId: string, currentStatus: boolean) => {
    try {
      const goal = goals.find(g => g.id === goalId);
      
      const { error } = await supabase
        .from('metas')
        .update({ atingida: !currentStatus })
        .eq('id', goalId)
        .eq('usuario_id', user?.id);

      if (error) throw error;

      // Se for meta de peso e estiver sendo marcada como concluída, atualizar peso do usuário
      if (goal?.tipo === 'peso' && !currentStatus) {
        const targetWeight = parseFloat(goal.valor_meta?.split(' ')[0] || '0');
        
        const { error: updateError } = await supabase
          .from('usuarios')
          .update({ peso: targetWeight })
          .eq('id', user?.id);

        if (updateError) {
          console.error('Erro ao atualizar peso do usuário:', updateError);
        } else {
          toast.success('Peso atualizado no seu perfil!');
        }
      }

      // Atualizar estado local imediatamente
      const updatedGoals = goals.map(goal => 
        goal.id === goalId 
          ? { ...goal, atingida: !currentStatus }
          : goal
      );
      setGoals(updatedGoals);

      // Recalcular progresso com os dados atualizados
      await calculateAllProgress(updatedGoals);

      toast.success(!currentStatus ? 'Meta marcada como concluída!' : 'Meta desmarcada');
    } catch (error) {
      console.error('Erro ao atualizar meta:', error);
      toast.error('Erro ao atualizar meta');
    }
  };

  const handleDeleteGoal = async (goalId: string) => {
    try {
      const { error } = await supabase
        .from('metas')
        .delete()
        .eq('id', goalId)
        .eq('usuario_id', user?.id);

      if (error) throw error;

      setGoals(goals.filter(goal => goal.id !== goalId));
      
      // Remove do estado de progresso
      const newProgress = { ...goalProgress };
      delete newProgress[goalId];
      setGoalProgress(newProgress);
      
      toast.success('Meta excluída com sucesso!');
    } catch (error) {
      console.error('Erro ao excluir meta:', error);
      toast.error('Erro ao excluir meta');
    }
  };

  const getGoalTypeData = (type: string | null) => {
    return goalTypes.find(g => g.id === type) || goalTypes[0];
  };

  const getStatusInfo = (status: GoalProgress['status'], daysLeft: number, goalType?: string) => {
    switch (status) {
      case 'completed':
        return { text: 'Concluída', color: 'text-green-600', bgColor: 'bg-green-100' };
      case 'overdue':
        return { text: 'Atrasada', color: 'text-red-600', bgColor: 'bg-red-100' };
      case 'behind':
        return { text: 'Atrasada', color: 'text-orange-600', bgColor: 'bg-orange-100' };
      case 'on_track':
        // Para metas diárias (água e calorias), sempre mostrar "Hoje"
        if (['agua', 'calorias'].includes(goalType || '')) {
          return { text: 'Hoje', color: 'text-blue-600', bgColor: 'bg-blue-100' };
        }
        return { 
          text: daysLeft === 0 ? 'Hoje' : daysLeft === 1 ? 'Amanhã' : `${daysLeft} dias`, 
          color: 'text-blue-600', 
          bgColor: 'bg-blue-100' 
        };
      default:
        return { text: 'Em andamento', color: 'text-gray-600', bgColor: 'bg-gray-100' };
    }
  };

  const getProgressBarColor = (status: GoalProgress['status']) => {
    switch (status) {
      case 'completed': return 'bg-green-500';
      case 'overdue': return 'bg-red-500';
      case 'behind': return 'bg-orange-500';
      case 'on_track': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">Metas</h2>
        <div className="bg-card rounded-xl p-6 text-center">
          <p className="text-muted-foreground">Carregando metas...</p>
        </div>
      </div>
    );
  }

  const activeGoals = goals.filter(goal => !goal.atingida);
  const completedGoals = goals.filter(goal => goal.atingida);

  return (
    <div className="space-y-6">
      {/* Metas Ativas */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-foreground">Metas Ativas</h2>
          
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
                  <Label>Descrição da Meta</Label>
                  <Input
                    placeholder="Ex: Beber mais água, perder peso..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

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

                    {/* Data limite apenas para metas que não são diárias */}
                    {!['agua', 'calorias'].includes(selectedType) && (
                      <div className="space-y-2">
                        <Label>Prazo</Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              className={cn(
                                "w-full justify-start text-left font-normal",
                                !deadline && "text-muted-foreground"
                              )}
                            >
                              <Calendar className="mr-2 h-4 w-4" />
                              {deadline ? (
                                format(deadline, "dd 'de' MMMM", { locale: ptBR })
                              ) : (
                                <span>Selecione uma data</span>
                              )}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <CalendarComponent
                              mode="single"
                              selected={deadline}
                              onSelect={setDeadline}
                              disabled={(date) => date < new Date()}
                              initialFocus
                              className="pointer-events-auto"
                            />
                          </PopoverContent>
                        </Popover>
                      </div>
                    )}

                    {/* Avisos específicos por tipo de meta */}
                    {selectedType === 'peso' && (
                      <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                        <p className="text-sm text-yellow-800">
                          <strong>Aviso:</strong> Para metas de peso, você deve marcar manualmente como concluída quando atingir o peso desejado. O peso será automaticamente atualizado no seu perfil.
                        </p>
                      </div>
                    )}

                    {(selectedType === 'agua' || selectedType === 'calorias') && (
                      <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                        <p className="text-sm text-blue-800">
                          <strong>Aviso:</strong> Esta é uma meta diária que deve ser cumprida todos os dias. O prazo será automaticamente definido para hoje.
                        </p>
                      </div>
                    )}

                    <Button onClick={handleCreateGoal} className="w-full">
                      Criar Meta
                    </Button>
                  </>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-3">
          {activeGoals.length === 0 ? (
            <div className="bg-card rounded-xl p-6 text-center">
              <p className="text-muted-foreground">Nenhuma meta ativa</p>
              <p className="text-sm text-muted-foreground mt-1">
                Clique no + para criar sua primeira meta
              </p>
            </div>
          ) : (
            activeGoals.map((goal) => {
              const goalType = getGoalTypeData(goal.tipo);
              const IconComponent = goalType.icon;
              const iconColor = goalType.color;
              const deadline = goal.data_limite ? new Date(goal.data_limite) : null;
              const progress = goalProgress[goal.id];
              const statusInfo = progress ? getStatusInfo(progress.status, progress.daysLeft, goal.tipo || undefined) : null;
              
              return (
                <div key={goal.id} className="bg-card rounded-xl p-4 space-y-3">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-lg bg-background">
                      <IconComponent className={`h-5 w-5 ${iconColor}`} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground">{goal.descricao}</h3>
                      <p className="text-sm text-muted-foreground">
                        {progress ? `${progress.current.toFixed(1)} / ${goal.valor_meta}` : goal.valor_meta}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      {statusInfo && (
                        <span className={cn(
                          "px-2 py-1 rounded-full text-xs font-medium",
                          statusInfo.color,
                          statusInfo.bgColor
                        )}>
                          {statusInfo.text}
                        </span>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleToggleGoal(goal.id, goal.atingida || false)}
                        className="h-8 w-8 p-0 text-green-600 hover:text-green-700"
                      >
                        <CheckCircle className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteGoal(goal.id)}
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Barra de Progresso */}
                  {progress && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Progresso</span>
                        <span className="font-medium">{Math.round(progress.percentage)}%</span>
                      </div>
                      <div className="w-full bg-secondary rounded-full h-2">
                        <div 
                          className={cn(
                            "h-2 rounded-full transition-all duration-300",
                            getProgressBarColor(progress.status)
                          )}
                          style={{ width: `${Math.min(progress.percentage, 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                  
                  {/* Mostrar prazo apenas para metas que não são diárias */}
                  {deadline && !['agua', 'calorias'].includes(goal.tipo || '') && (
                    <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <span>
                        Prazo: {format(deadline, "dd 'de' MMMM", { locale: ptBR })}
                      </span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Metas Concluídas */}
      {completedGoals.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground">Metas Concluídas</h2>
          <div className="space-y-3">
            {completedGoals.map((goal) => {
              const goalType = getGoalTypeData(goal.tipo);
              const IconComponent = goalType.icon;
              const iconColor = goalType.color;
              const deadline = goal.data_limite ? new Date(goal.data_limite) : null;
              const progress = goalProgress[goal.id];
              
              return (
                <div key={goal.id} className="bg-card rounded-xl p-4 space-y-3 opacity-75">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-lg bg-background">
                      <IconComponent className={`h-5 w-5 ${iconColor}`} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground line-through">{goal.descricao}</h3>
                      {/* Mostrar progresso apenas para metas que não são de peso */}
                      {goal.tipo !== 'peso' && (
                        <p className="text-sm text-muted-foreground">
                          {progress ? `${progress.current.toFixed(1)} / ${goal.valor_meta}` : goal.valor_meta}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-1 rounded-full text-xs font-medium text-green-600 bg-green-100">
                        Concluída
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleToggleGoal(goal.id, goal.atingida || false)}
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                      >
                        <CheckCircle className="h-4 w-4 fill-green-500 text-green-500" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteGoal(goal.id)}
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Barra de Progresso Concluída */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Progresso</span>
                      <span className="font-medium text-green-600">100%</span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div className="h-2 rounded-full bg-green-500 w-full" />
                    </div>
                  </div>
                  {/* Mostrar prazo apenas para metas que não são diárias */}
                  {deadline && !['agua', 'calorias'].includes(goal.tipo || '') && (
                    <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <span>
                        Prazo: {format(deadline, "dd 'de' MMMM", { locale: ptBR })}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
