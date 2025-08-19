-- Criar função para buscar total de água consumida em um dia
CREATE OR REPLACE FUNCTION public.get_water_total(
  p_user_id UUID,
  p_date DATE
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  total_ml INTEGER;
BEGIN
  SELECT COALESCE(SUM(quantidade_ml), 0)
  INTO total_ml
  FROM public.agua
  WHERE usuario_id = p_user_id AND data = p_date;
  
  RETURN total_ml;
END;
$$;

-- Criar função para adicionar consumo de água
CREATE OR REPLACE FUNCTION public.add_water_intake(
  p_user_id UUID,
  p_quantidade_ml INTEGER,
  p_data DATE,
  p_horario TIME
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.agua (usuario_id, quantidade_ml, data, horario)
  VALUES (p_user_id, p_quantidade_ml, p_data, p_horario);
END;
$$;