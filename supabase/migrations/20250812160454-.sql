-- Disable RLS on all user tables since we're implementing custom auth
ALTER TABLE public.usuarios DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.metas DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.agua DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercicios DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.analise_corporal DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.saldo_calorico DISABLE ROW LEVEL SECURITY;

-- Drop all existing RLS policies since they're no longer needed
DROP POLICY IF EXISTS "Usuários autenticados podem ver e editar apenas seus próprios" ON public.usuarios;
DROP POLICY IF EXISTS "Usuários autenticados podem ver apenas suas próprias metas" ON public.metas;
DROP POLICY IF EXISTS "Usuários autenticados podem inserir apenas suas próprias meta" ON public.metas;
DROP POLICY IF EXISTS "Usuários autenticados podem editar apenas suas próprias metas" ON public.metas;
DROP POLICY IF EXISTS "Usuários autenticados podem deletar apenas suas próprias meta" ON public.metas;
DROP POLICY IF EXISTS "Usuários autenticados podem ver apenas seus próprios lembrete" ON public.agua;
DROP POLICY IF EXISTS "Usuários autenticados podem inserir apenas seus próprios lemb" ON public.agua;
DROP POLICY IF EXISTS "Usuários autenticados podem editar apenas seus próprios lembr" ON public.agua;
DROP POLICY IF EXISTS "Usuários autenticados podem deletar apenas seus próprios lemb" ON public.agua;
DROP POLICY IF EXISTS "Usuários autenticados podem ver apenas seus próprios exercíc" ON public.exercicios;
DROP POLICY IF EXISTS "Usuários autenticados podem inserir apenas seus próprios exer" ON public.exercicios;
DROP POLICY IF EXISTS "Usuários autenticados podem editar apenas seus próprios exerc" ON public.exercicios;
DROP POLICY IF EXISTS "Usuários autenticados podem deletar apenas seus próprios exer" ON public.exercicios;
DROP POLICY IF EXISTS "Usuários autenticados podem ver apenas suas próprias análise" ON public.analise_corporal;
DROP POLICY IF EXISTS "Usuários autenticados podem inserir apenas suas próprias aná" ON public.analise_corporal;
DROP POLICY IF EXISTS "Usuários autenticados podem editar apenas suas próprias anál" ON public.analise_corporal;
DROP POLICY IF EXISTS "Usuários autenticados podem deletar apenas suas próprias aná" ON public.analise_corporal;
DROP POLICY IF EXISTS "Usuários autenticados podem ver apenas seus próprios registro" ON public.saldo_calorico;
DROP POLICY IF EXISTS "Usuários autenticados podem inserir apenas seus próprios regi" ON public.saldo_calorico;
DROP POLICY IF EXISTS "Usuários autenticados podem editar apenas seus próprios regis" ON public.saldo_calorico;
DROP POLICY IF EXISTS "Usuários autenticados podem deletar apenas seus próprios regi" ON public.saldo_calorico;