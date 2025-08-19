import { Activity, Plus, Filter, Zap } from "lucide-react";
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { parseISO } from "date-fns";
import { isTodayInTimezone, isThisWeekInTimezone, isThisMonthInTimezone } from "@/lib/timezone";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { SwipeableExerciseItem } from "./SwipeableExerciseItem";

interface Exercise {
  id: string;
  nome_exercicio: string;
  duracao_minutos: number | null;
  calorias_gastas: number | null;
  criado_em: string | null;
  usuario_id: string;
}

type FilterType = "all" | "today" | "week" | "month";

export function ExercisesList() {
  const { user } = useAuth();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [exerciseName, setExerciseName] = useState("");
  const [exerciseDuration, setExerciseDuration] = useState("");
  const [intensity, setIntensity] = useState("moderada");
  const [isCalculating, setIsCalculating] = useState(false);
  const [filter, setFilter] = useState<FilterType>("all");

  console.log("ExercisesList component rendering", { user: user?.id, exercises: exercises.length });

  // Carregar exercícios do usuário
  useEffect(() => {
    if (user) {
      fetchExercises();
    }
  }, [user]);

  const fetchExercises = async () => {
    try {
      setLoading(true);
      console.log("Fetching exercises for user:", user?.id);
      
      const { data, error } = await supabase
        .from('exercicios')
        .select('*')
        .eq('usuario_id', user?.id)
        .order('criado_em', { ascending: false });

      if (error) {
        console.error("Supabase error:", error);
        throw error;
      }
      
      console.log("Fetched exercises:", data);
      setExercises((data as any) || []);
    } catch (error) {
      console.error('Erro ao carregar exercícios:', error);
      toast.error('Erro ao carregar exercícios');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteExercise = async (exerciseId: string) => {
    try {
      console.log("Deleting exercise:", exerciseId);
      
      const { error } = await supabase
        .from('exercicios')
        .delete()
        .eq('id', exerciseId)
        .eq('usuario_id', user?.id); // Segurança adicional

      if (error) {
        console.error("Delete error:", error);
        throw error;
      }

      // Remove do estado local
      setExercises(exercises.filter(ex => ex.id !== exerciseId));
      toast.success('Exercício excluído com sucesso!');
      console.log("Exercise deleted successfully");
    } catch (error) {
      console.error('Erro ao excluir exercício:', error);
      toast.error('Erro ao excluir exercício');
    }
  };

  const handleAddExercise = async () => {
    if (!user) {
      toast.error('Você precisa estar logado para adicionar exercícios');
      return;
    }

    if (exerciseName.trim() && exerciseDuration.trim()) {
      try {
        setIsCalculating(true);
        console.log("Starting exercise calculation...", { exerciseName, exerciseDuration, intensity });
        
        // Calculate calories using AI
        const { data: caloriesData, error: caloriesError } = await supabase.functions.invoke(
          'calculate-exercise-calories',
          {
            body: {
              exercicio: exerciseName.trim(),
              duracaoMinutos: parseInt(exerciseDuration),
              intensidade: intensity,
              userId: user.id
            }
          }
        );

        console.log("AI calculation result:", { caloriesData, caloriesError });

        if (caloriesError) {
          console.error('Erro ao calcular calorias:', caloriesError);
          toast.error('Erro ao calcular calorias. Exercício salvo sem calorias.');
        }

        const calculatedCalories = caloriesData?.calorias || null;
        console.log("Calculated calories:", calculatedCalories);

        // Save exercise to database
        const insertData = {
          nome_exercicio: exerciseName.trim(),
          duracao_minutos: parseInt(exerciseDuration),
          calorias_gastas: calculatedCalories,
          usuario_id: user.id
        };
        
        console.log("Inserting exercise:", insertData);

        const { data, error } = await supabase
          .from('exercicios')
          .insert(insertData as any)
          .select()
          .single();

        if (error) {
          console.error("Insert error:", error);
          throw error;
        }

        console.log("Exercise inserted successfully:", data);
        setExercises([(data as any), ...exercises]);
        setExerciseName("");
        setExerciseDuration("");
        setIntensity("moderada");
        setIsOpen(false);
        
        if (calculatedCalories) {
          toast.success(`Exercício adicionado! ${calculatedCalories} kcal calculadas pela IA`);
        } else {
          toast.success('Exercício adicionado com sucesso!');
        }
      } catch (error) {
        console.error('Erro ao adicionar exercício:', error);
        toast.error('Erro ao adicionar exercício');
      } finally {
        setIsCalculating(false);
      }
    }
  };

  const getFilteredExercises = () => {
    return exercises.filter(exercise => {
      const exerciseDateTime = exercise.criado_em || new Date().toISOString();
      
      switch (filter) {
        case "today":
          return isTodayInTimezone(exerciseDateTime);
        case "week":
          return isThisWeekInTimezone(exerciseDateTime);
        case "month":
          return isThisMonthInTimezone(exerciseDateTime);
        default:
          return true;
      }
    }).sort((a, b) => new Date(b.criado_em || 0).getTime() - new Date(a.criado_em || 0).getTime());
  };

  const filteredExercises = getFilteredExercises();
  
  const getTotalCalories = () => {
    return filteredExercises.reduce((total, exercise) => total + (exercise.calorias_gastas || 0), 0);
  };

  const getFilterLabel = (filterType: FilterType) => {
    switch (filterType) {
      case "today": return "Hoje";
      case "week": return "Esta Semana";
      case "month": return "Este Mês";
      default: return "Todos";
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="bg-card rounded-xl p-6 text-center">
          <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-3 animate-pulse" />
          <p className="text-muted-foreground">Carregando exercícios...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-foreground">Exercícios</h2>
          
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="h-8 w-8 p-0">
                <Plus className="h-4 w-4" />
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Adicionar Exercício</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="exercise-name">Nome do Exercício</Label>
                  <Input
                    id="exercise-name"
                    placeholder="Ex: Corrida, Musculação..."
                    value={exerciseName}
                    onChange={(e) => setExerciseName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="exercise-duration">Duração (minutos)</Label>
                  <Input
                    id="exercise-duration"
                    type="number"
                    placeholder="Ex: 30, 45..."
                    value={exerciseDuration}
                    onChange={(e) => setExerciseDuration(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="intensity">Intensidade</Label>
                  <Select value={intensity} onValueChange={setIntensity}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="baixa">Baixa</SelectItem>
                      <SelectItem value="moderada">Moderada</SelectItem>
                      <SelectItem value="alta">Alta</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button 
                  onClick={handleAddExercise} 
                  className="w-full" 
                  disabled={isCalculating}
                >
                  {isCalculating ? (
                    <>
                      <Zap className="h-4 w-4 mr-2 animate-pulse" />
                      Calculando calorias com IA...
                    </>
                  ) : (
                    'Adicionar Exercício'
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filter Section */}
        <div className="flex items-center space-x-3">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={filter} onValueChange={(value: FilterType) => setFilter(value)}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="today">Hoje</SelectItem>
              <SelectItem value="week">Esta Semana</SelectItem>
              <SelectItem value="month">Este Mês</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Stats Card */}
        <div className="bg-card rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-foreground">
                {getFilterLabel(filter)}
              </h3>
              <p className="text-sm text-muted-foreground">
                {filteredExercises.length} exercício{filteredExercises.length !== 1 ? 's' : ''}
              </p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-chart-3">
                {getTotalCalories()}
              </div>
              <div className="text-sm text-muted-foreground">
                kcal queimadas
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Exercises List */}
      <div className="space-y-3">
        {filteredExercises.length === 0 ? (
          <div className="bg-card rounded-xl p-6 text-center">
            <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">
              Nenhum exercício encontrado para {getFilterLabel(filter).toLowerCase()}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              Adicione um novo exercício clicando no +
            </p>
          </div>
        ) : (
          filteredExercises.map((exercise) => (
            <SwipeableExerciseItem
              key={exercise.id}
              exercise={exercise}
              onDelete={handleDeleteExercise}
            />
          ))
        )}
      </div>
    </div>
  );
}