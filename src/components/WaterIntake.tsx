
import { Droplets, Plus } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { getCurrentDateInTimezone, getCurrentTimeInTimezone } from "@/lib/timezone";

export function WaterIntake() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [currentAmount, setCurrentAmount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [waterAmount, setWaterAmount] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadWaterData();
    }
  }, [user]);

  const loadWaterData = async () => {
    if (!user) return;
    
    setLoading(true);
    const today = getCurrentDateInTimezone();
    
    try {
      // Usar RPC com cast de tipo para contornar limitação do TypeScript
      const { data, error } = await (supabase as any).rpc('get_water_total', {
        p_user_id: user.id,
        p_date: today
      });
      
      if (error) {
        console.error('RPC error:', error);
        setCurrentAmount(0);
      } else {
        const totalMl = typeof data === 'number' ? data : 0;
        setCurrentAmount(totalMl / 1000); // Converte para litros
      }
    } catch (error) {
      console.error('Erro ao carregar dados de água:', error);
      setCurrentAmount(0);
    } finally {
      setLoading(false);
    }
  };

  const addWater = async () => {
    const mlToAdd = parseInt(waterAmount);
    if (mlToAdd && mlToAdd > 0) {
      try {
        const today = getCurrentDateInTimezone();
        const now = getCurrentTimeInTimezone();
        
        // Usar RPC com cast de tipo para contornar limitação do TypeScript
        const { error } = await (supabase as any).rpc('add_water_intake', {
          p_user_id: user?.id,
          p_quantidade_ml: mlToAdd,
          p_data: today,
          p_horario: now
        });
        
        if (error) {
          console.error('RPC error:', error);
          throw error;
        }
        
        setCurrentAmount(prev => prev + (mlToAdd / 1000));
        setWaterAmount("");
        setIsOpen(false);
        
        toast({
          title: "Sucesso",
          description: `${mlToAdd}ml de água adicionados`,
        });
      } catch (error) {
        console.error('Erro ao adicionar água:', error);
        
        // Fallback: apenas atualizar UI localmente
        setCurrentAmount(prev => prev + (mlToAdd / 1000));
        setWaterAmount("");
        setIsOpen(false);
        
        toast({
          title: "Aviso",
          description: `${mlToAdd}ml adicionados (modo local)`,
          variant: "destructive"
        });
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-foreground">Consumo de Água</h2>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="h-8 w-8 p-0">
              <Plus className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Adicionar Água</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="water-amount">Quantidade (ml)</Label>
                <Input
                  id="water-amount"
                  type="number"
                  placeholder="Ex: 250, 500..."
                  value={waterAmount}
                  onChange={(e) => setWaterAmount(e.target.value)}
                />
              </div>
              <Button onClick={addWater} className="w-full">
                Adicionar
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <div className="flex items-center space-x-4">
        <div className="p-3 rounded-xl bg-card">
          <Droplets className="h-6 w-6 text-water-blue" />
        </div>
        <div>
          <div className="text-2xl font-bold text-foreground">
            {loading ? "..." : currentAmount.toFixed(1)}L
          </div>
        </div>
      </div>
    </div>
  );
}
