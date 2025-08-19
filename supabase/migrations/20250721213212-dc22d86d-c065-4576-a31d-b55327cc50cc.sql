-- Corrigir a coluna saldo_calorico para ter valor padrão
ALTER TABLE public.saldo_calorico 
ALTER COLUMN saldo_calorico SET DEFAULT 0;

-- Criar ou substituir trigger para calcular automaticamente o saldo calórico
CREATE OR REPLACE FUNCTION public.calculate_caloric_balance()
RETURNS TRIGGER AS $$
BEGIN
  -- Calcular saldo calórico (consumidas - gastas)
  NEW.saldo_calorico = COALESCE(NEW.calorias_consumidas, 0) - COALESCE(NEW.calorias_gastas, 0);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Criar trigger para calcular automaticamente antes de inserir ou atualizar
DROP TRIGGER IF EXISTS trigger_calculate_caloric_balance ON public.saldo_calorico;
CREATE TRIGGER trigger_calculate_caloric_balance
  BEFORE INSERT OR UPDATE ON public.saldo_calorico
  FOR EACH ROW
  EXECUTE FUNCTION public.calculate_caloric_balance();