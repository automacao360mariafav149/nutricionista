import { Target, Droplets, Zap, Activity } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { getCurrentDateInTimezone } from "@/lib/timezone";

interface Goal {
  id: string;
  tipo: string;
  descricao: string;
  valor_meta: string;
  current: number;
  target: number;
  unit: string;
  icon: any;
  color: string;
}

const getGoalIcon = (tipo: string) => {
  switch (tipo) {
    case 'agua': return Droplets;
    case 'peso': return Target;
    case 'calorias': return Zap;
    case 'exercicio': return Activity;
    default: return Target;
  }
};

const getGoalColor = (tipo: string) => {
  switch (tipo) {
    case 'agua': return "text-water-blue";
    case 'peso': return "text-chart-2";
    case 'calorias': return "text-chart-1";
    case 'exercicio': return "text-chart-3";
    default: return "text-chart-2";
  }
};

export function Goals() {
  const { user } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadGoals();
    }
  }, [user]);

  const loadGoals = async () => {
    if (!user) return;
    
    try {
      const { data: metas } = await supabase
        .from('metas')
        .select('*')
        .eq('usuario_id', user.id)
        .eq('atingida', false)
        .order('criado_em', { ascending: false })
        .limit(4);

      if (metas) {
        const goalsWithProgress = await Promise.all(
          metas.map(async (meta) => {
            let current = 0;
            let target = 0;
            let unit = '';

            // Extrair valor numérico da meta
            const metaValue = meta.valor_meta?.match(/\d+/);
            target = metaValue ? parseInt(metaValue[0]) : 0;

            // Determinar unidade
            if (meta.valor_meta?.includes('L')) unit = 'L';
            else if (meta.valor_meta?.includes('kg')) unit = 'kg';
            else if (meta.valor_meta?.includes('kcal')) unit = 'kcal';

            // Calcular progresso atual baseado no tipo
            if (meta.tipo === 'agua') {
              try {
                const today = getCurrentDateInTimezone();
                // Usar RPC com cast de tipo para contornar limitação do TypeScript
                const { data: waterTotal } = await (supabase as any).rpc('get_water_total', {
                  p_user_id: user.id,
                  p_date: today
                });
                const totalMl = typeof waterTotal === 'number' ? waterTotal : 0;
                current = totalMl / 1000; // Converter para litros
              } catch (error) {
                console.error('Erro ao buscar dados de água:', error);
                current = 0;
              }
            } else if (meta.tipo === 'calorias') {
              const today = getCurrentDateInTimezone();
              const { data: calorieData } = await supabase
                .from('saldo_calorico')
                .select('calorias_consumidas')
                .eq('usuario_id', user.id)
                .eq('data', today);
              current = calorieData?.reduce((sum, record) => sum + (record.calorias_consumidas || 0), 0) || 0;
            } else if (meta.tipo === 'exercicio') {
              const startDate = meta.criado_em?.split('T')[0];
              const endDate = meta.data_limite;
              const { data: exerciseData } = await supabase
                .from('exercicios')
                .select('calorias_gastas')
                .eq('usuario_id', user.id)
                .gte('criado_em', startDate)
                .lte('criado_em', `${endDate}T23:59:59`);
              current = exerciseData?.reduce((sum, record) => sum + (record.calorias_gastas || 0), 0) || 0;
            } else if (meta.tipo === 'peso') {
              const { data: weightData } = await supabase
                .from('analise_corporal')
                .select('peso')
                .eq('usuario_id', user.id)
                .order('criado_em', { ascending: false })
                .limit(1)
                .maybeSingle();
              current = weightData?.peso || 0;
            }

            return {
              id: meta.id,
              tipo: meta.tipo,
              descricao: meta.descricao,
              valor_meta: meta.valor_meta,
              current,
              target,
              unit,
              icon: getGoalIcon(meta.tipo),
              color: getGoalColor(meta.tipo)
            };
          })
        );

        setGoals(goalsWithProgress);
      }
    } catch (error) {
      console.error('Erro ao carregar metas:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">Metas</h2>
        <div className="text-center text-muted-foreground">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">Metas</h2>
      <div className="space-y-3">
        {goals.length === 0 ? (
          <div className="text-center text-muted-foreground py-4">
            Nenhuma meta definida
          </div>
        ) : (
          goals.map((goal) => {
            const IconComponent = goal.icon;
            const percentage = Math.min((goal.current / goal.target) * 100, 100);
            
            return (
              <div key={goal.id} className="flex items-center space-x-4">
                <div className="p-2 rounded-lg bg-card">
                  <IconComponent className={`h-4 w-4 ${goal.color}`} />
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-foreground">
                      {goal.descricao}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {goal.current}{goal.unit} / {goal.target}{goal.unit}
                    </span>
                  </div>
                  <Progress value={percentage} className="h-2" />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}