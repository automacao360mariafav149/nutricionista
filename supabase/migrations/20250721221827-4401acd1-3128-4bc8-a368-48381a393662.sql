-- Fix security issues and enable RLS on critical tables

-- 1. Enable RLS on missing tables
ALTER TABLE public.chat_histories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tokens ENABLE ROW LEVEL SECURITY;

-- 2. Create RLS policies for chat_histories (restrict access)
CREATE POLICY "No public access to chat histories" 
ON public.chat_histories 
FOR ALL 
USING (false);

-- 3. Create RLS policies for chats (restrict access)
CREATE POLICY "No public access to chats" 
ON public.chats 
FOR ALL 
USING (false);

-- 4. Create RLS policies for documents (restrict access)
CREATE POLICY "No public access to documents" 
ON public.documents 
FOR ALL 
USING (false);

-- 5. Create RLS policies for tokens (restrict access)
CREATE POLICY "No public access to tokens" 
ON public.tokens 
FOR ALL 
USING (false);

-- 6. Fix security definer functions and search_path
CREATE OR REPLACE FUNCTION public.get_water_total(p_user_id uuid, p_date date)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  total_ml INTEGER;
BEGIN
  SELECT COALESCE(SUM(quantidade_ml), 0)
  INTO total_ml
  FROM public.agua
  WHERE usuario_id = p_user_id AND data = p_date;
  
  RETURN total_ml;
END;
$function$;

CREATE OR REPLACE FUNCTION public.add_water_intake(p_user_id uuid, p_quantidade_ml integer, p_data date, p_horario time without time zone)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  INSERT INTO public.agua (usuario_id, quantidade_ml, data, horario)
  VALUES (p_user_id, p_quantidade_ml, p_data, p_horario);
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  INSERT INTO public.usuarios (id, email)
  VALUES (new.id, new.email);
  RETURN new;
END;
$function$;

-- 7. Update RLS policies to be more restrictive (remove anonymous access where not needed)
-- Update usuarios policies to require authentication
DROP POLICY IF EXISTS "Usuários podem ver e editar apenas seus próprios dados" ON public.usuarios;
DROP POLICY IF EXISTS "Usuários podem inserir seus próprios dados" ON public.usuarios;

CREATE POLICY "Usuários autenticados podem ver e editar apenas seus próprios dados" 
ON public.usuarios 
FOR ALL 
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Update agua policies to require authentication
DROP POLICY IF EXISTS "Usuários podem ver apenas seus próprios lembretes de água" ON public.agua;
DROP POLICY IF EXISTS "Usuários podem inserir apenas seus próprios lembretes de águ" ON public.agua;
DROP POLICY IF EXISTS "Usuários podem editar apenas seus próprios lembretes de água" ON public.agua;
DROP POLICY IF EXISTS "Usuários podem deletar apenas seus próprios lembretes de águ" ON public.agua;

CREATE POLICY "Usuários autenticados podem ver apenas seus próprios lembretes de água" 
ON public.agua 
FOR SELECT 
TO authenticated
USING (auth.uid() = usuario_id);

CREATE POLICY "Usuários autenticados podem inserir apenas seus próprios lembretes de água" 
ON public.agua 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Usuários autenticados podem editar apenas seus próprios lembretes de água" 
ON public.agua 
FOR UPDATE 
TO authenticated
USING (auth.uid() = usuario_id)
WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Usuários autenticados podem deletar apenas seus próprios lembretes de água" 
ON public.agua 
FOR DELETE 
TO authenticated
USING (auth.uid() = usuario_id);

-- Update metas policies to require authentication
DROP POLICY IF EXISTS "Usuários podem ver apenas suas próprias metas" ON public.metas;
DROP POLICY IF EXISTS "Usuários podem inserir apenas suas próprias metas" ON public.metas;
DROP POLICY IF EXISTS "Usuários podem editar apenas suas próprias metas" ON public.metas;
DROP POLICY IF EXISTS "Usuários podem deletar apenas suas próprias metas" ON public.metas;

CREATE POLICY "Usuários autenticados podem ver apenas suas próprias metas" 
ON public.metas 
FOR SELECT 
TO authenticated
USING (auth.uid() = usuario_id);

CREATE POLICY "Usuários autenticados podem inserir apenas suas próprias metas" 
ON public.metas 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Usuários autenticados podem editar apenas suas próprias metas" 
ON public.metas 
FOR UPDATE 
TO authenticated
USING (auth.uid() = usuario_id)
WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Usuários autenticados podem deletar apenas suas próprias metas" 
ON public.metas 
FOR DELETE 
TO authenticated
USING (auth.uid() = usuario_id);

-- Update exercicios policies to require authentication
DROP POLICY IF EXISTS "Usuários podem ver apenas seus próprios exercícios" ON public.exercicios;
DROP POLICY IF EXISTS "Usuários podem inserir apenas seus próprios exercícios" ON public.exercicios;
DROP POLICY IF EXISTS "Usuários podem editar apenas seus próprios exercícios" ON public.exercicios;
DROP POLICY IF EXISTS "Usuários podem deletar apenas seus próprios exercícios" ON public.exercicios;

CREATE POLICY "Usuários autenticados podem ver apenas seus próprios exercícios" 
ON public.exercicios 
FOR SELECT 
TO authenticated
USING (auth.uid() = usuario_id);

CREATE POLICY "Usuários autenticados podem inserir apenas seus próprios exercícios" 
ON public.exercicios 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Usuários autenticados podem editar apenas seus próprios exercícios" 
ON public.exercicios 
FOR UPDATE 
TO authenticated
USING (auth.uid() = usuario_id)
WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Usuários autenticados podem deletar apenas seus próprios exercícios" 
ON public.exercicios 
FOR DELETE 
TO authenticated
USING (auth.uid() = usuario_id);

-- Update analise_corporal policies to require authentication
DROP POLICY IF EXISTS "Usuários podem ver apenas suas próprias análises corporais" ON public.analise_corporal;
DROP POLICY IF EXISTS "Usuários podem inserir apenas suas próprias análises corpora" ON public.analise_corporal;
DROP POLICY IF EXISTS "Usuários podem editar apenas suas próprias análises corporai" ON public.analise_corporal;
DROP POLICY IF EXISTS "Usuários podem deletar apenas suas próprias análises corpora" ON public.analise_corporal;

CREATE POLICY "Usuários autenticados podem ver apenas suas próprias análises corporais" 
ON public.analise_corporal 
FOR SELECT 
TO authenticated
USING (auth.uid() = usuario_id);

CREATE POLICY "Usuários autenticados podem inserir apenas suas próprias análises corporais" 
ON public.analise_corporal 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Usuários autenticados podem editar apenas suas próprias análises corporais" 
ON public.analise_corporal 
FOR UPDATE 
TO authenticated
USING (auth.uid() = usuario_id)
WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Usuários autenticados podem deletar apenas suas próprias análises corporais" 
ON public.analise_corporal 
FOR DELETE 
TO authenticated
USING (auth.uid() = usuario_id);

-- Update saldo_calorico policies to require authentication
DROP POLICY IF EXISTS "Usuários podem ver apenas seus próprios registros calóricos" ON public.saldo_calorico;
DROP POLICY IF EXISTS "Usuários podem inserir apenas seus próprios registros calóri" ON public.saldo_calorico;
DROP POLICY IF EXISTS "Usuários podem editar apenas seus próprios registros calóric" ON public.saldo_calorico;
DROP POLICY IF EXISTS "Usuários podem deletar apenas seus próprios registros calóri" ON public.saldo_calorico;

CREATE POLICY "Usuários autenticados podem ver apenas seus próprios registros calóricos" 
ON public.saldo_calorico 
FOR SELECT 
TO authenticated
USING (auth.uid() = usuario_id);

CREATE POLICY "Usuários autenticados podem inserir apenas seus próprios registros calóricos" 
ON public.saldo_calorico 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Usuários autenticados podem editar apenas seus próprios registros calóricos" 
ON public.saldo_calorico 
FOR UPDATE 
TO authenticated
USING (auth.uid() = usuario_id)
WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Usuários autenticados podem deletar apenas seus próprios registros calóricos" 
ON public.saldo_calorico 
FOR DELETE 
TO authenticated
USING (auth.uid() = usuario_id);