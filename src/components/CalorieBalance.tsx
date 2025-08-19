
import { TrendingUp, TrendingDown, Minus, Plus } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { getCurrentDateInTimezone, getDayBoundariesInTimezone } from "@/lib/timezone";

export function CalorieBalance() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [consumed, setConsumed] = useState(0);
  const [burned, setBurned] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [caloriesAmount, setCaloriesAmount] = useState("");
  const [loading, setLoading] = useState(true);
  
  const balance = consumed - burned;
  
  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    
    setLoading(true);
    const today = getCurrentDateInTimezone();
    const { startOfDay, endOfDay } = getDayBoundariesInTimezone(today);
    
    try {
      // Buscar calorias consumidas
      const { data: consumedData } = await supabase
        .from('saldo_calorico')
        .select('calorias_consumidas')
        .eq('usuario_id', user.id)
        .eq('data', today);
      
      // Buscar calorias queimadas dos exercícios - usando filtro de timestamp brasileiro
      const { data: exerciseData } = await supabase
        .from('exercicios')
        .select('calorias_gastas')
        .eq('usuario_id', user.id)
        .gte('criado_em', startOfDay)
        .lte('criado_em', endOfDay);
      
      const totalConsumed = consumedData?.reduce((sum, record) => sum + (record.calorias_consumidas || 0), 0) || 0;
      const totalBurned = exerciseData?.reduce((sum, record) => sum + (record.calorias_gastas || 0), 0) || 0;
      
      setConsumed(totalConsumed);
      setBurned(totalBurned);
    } catch (error) {
      console.error('Erro ao carregar dados calóricos:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar dados calóricos",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const addCalories = async () => {
    const caloriesToAdd = parseInt(caloriesAmount);
    if (caloriesToAdd && caloriesToAdd > 0) {
      try {
        const today = getCurrentDateInTimezone();
        
        // Verificar se já existe registro para hoje
        const { data: existing } = await supabase
          .from('saldo_calorico')
          .select('*')
          .eq('usuario_id', user?.id)
          .eq('data', today)
          .maybeSingle();
        
        if (existing) {
          // Atualizar registro existente
          await supabase
            .from('saldo_calorico')
            .update({ 
              calorias_consumidas: (existing.calorias_consumidas || 0) + caloriesToAdd 
            })
            .eq('id', existing.id);
        } else {
          // Criar novo registro - não inserir saldo_calorico pois é coluna calculada
          await supabase
            .from('saldo_calorico')
            .insert({
              usuario_id: user?.id,
              data: today,
              calorias_consumidas: caloriesToAdd,
              calorias_gastas: 0
            });
        }
        
        setConsumed(prev => prev + caloriesToAdd);
        setCaloriesAmount("");
        setIsOpen(false);
        
        // Recarregar dados para garantir sincronização
        await loadData();
        
        // Disparar evento para atualizar outras componentes
        window.dispatchEvent(new CustomEvent('caloriesUpdated'));
        
        toast({
          title: "Sucesso",
          description: `${caloriesToAdd} calorias adicionadas`,
        });
      } catch (error) {
        console.error('Erro ao adicionar calorias:', error);
        toast({
          title: "Erro",
          description: "Erro ao adicionar calorias",
          variant: "destructive"
        });
      }
    }
  };
  
  const getBalanceIcon = () => {
    if (balance > 0) return TrendingUp;
    if (balance < 0) return TrendingDown;
    return Minus;
  };
  
  const getBalanceColor = () => {
    if (balance > 0) return "text-chart-2";
    if (balance < 0) return "text-chart-1";
    return "text-muted-foreground";
  };
  
  const BalanceIcon = getBalanceIcon();
  
  return (
    <div className="bg-card rounded-xl p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-foreground">Saldo Calórico</h2>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="h-8 w-8 p-0">
              <Plus className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Adicionar Calorias</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="calories-amount">Calorias Consumidas</Label>
                <Input
                  id="calories-amount"
                  type="number"
                  placeholder="Ex: 250, 500..."
                  value={caloriesAmount}
                  onChange={(e) => setCaloriesAmount(e.target.value)}
                />
              </div>
              <Button onClick={addCalories} className="w-full">
                Adicionar
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        <div className="text-center space-y-1">
          <div className="text-2xl font-bold text-chart-1">
            {loading ? "..." : consumed}
          </div>
          <div className="text-sm text-muted-foreground">
            Consumidas
          </div>
        </div>
        
        <div className="text-center space-y-1">
          <div className="text-2xl font-bold text-chart-2">
            {loading ? "..." : burned}
          </div>
          <div className="text-sm text-muted-foreground">
            Queimadas
          </div>
        </div>
      </div>
      
      <div className="flex items-center justify-center space-x-2 pt-2 border-t border-border">
        <BalanceIcon className={`h-5 w-5 ${getBalanceColor()}`} />
        <span className={`text-lg font-semibold ${getBalanceColor()}`}>
          {Math.abs(balance)} kcal
        </span>
        <span className="text-sm text-muted-foreground">
          {balance > 0 ? "excesso" : balance < 0 ? "déficit" : "equilibrio"}
        </span>
      </div>
    </div>
  );
}
