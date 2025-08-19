
import { Activity } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { getDayBoundariesInTimezone } from "@/lib/timezone";

interface Exercise {
  id: string;
  nome_exercicio: string;
  duracao_minutos: number;
  calorias_gastas: number;
  criado_em: string;
}

export function RecentActivities() {
  const { user } = useAuth();
  const [activities, setActivities] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadActivities();
    }
  }, [user]);

  const loadActivities = async () => {
    if (!user) return;
    
    try {
      // Buscar atividades recentes, priorizando as do dia atual no fuso brasileiro
      const { startOfDay } = getDayBoundariesInTimezone();
      
      const { data } = await supabase
        .from('exercicios')
        .select('*')
        .eq('usuario_id', user.id)
        .order('criado_em', { ascending: false })
        .limit(3);
      
      setActivities(data || []);
    } catch (error) {
      console.error('Erro ao carregar atividades:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">Atividades Recentes</h2>
        <div className="text-center text-muted-foreground">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">Atividades Recentes</h2>
      
      <div className="space-y-3">
        {activities.length === 0 ? (
          <div className="text-center text-muted-foreground py-4">
            Nenhuma atividade recente
          </div>
        ) : (
          activities.map((activity) => {
            return (
              <div key={activity.id} className="flex items-center space-x-4">
                <div className="p-3 rounded-xl bg-card">
                  <Activity className="h-6 w-6 text-activity-running" />
                </div>
                <div className="flex-1">
                  <div className="text-lg font-medium text-foreground">
                    {activity.duracao_minutos} min
                  </div>
                  <div className="text-muted-foreground">
                    {activity.nome_exercicio}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {activity.calorias_gastas} kcal
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
