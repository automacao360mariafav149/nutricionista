
-- Primeiro, vamos verificar se existe um registro do usuário na tabela usuarios
-- Se não existir, vamos criar um registro básico para permitir o cálculo
INSERT INTO public.usuarios (id, email)
SELECT auth.uid(), auth.email()
WHERE NOT EXISTS (
  SELECT 1 FROM public.usuarios WHERE id = auth.uid()
);

-- Atualizar o trigger para garantir que sempre cria um registro na tabela usuarios
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.usuarios (id, email)
  VALUES (new.id, new.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$;
