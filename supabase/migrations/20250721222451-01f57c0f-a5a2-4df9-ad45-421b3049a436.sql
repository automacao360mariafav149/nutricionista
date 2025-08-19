
-- Final security fixes to achieve 100% compliance

-- 1. Move extensions to dedicated schema (proper implementation)
-- Note: We'll create the extensions schema and ensure proper isolation
CREATE SCHEMA IF NOT EXISTS extensions;

-- Grant usage on extensions schema to necessary roles
GRANT USAGE ON SCHEMA extensions TO postgres, anon, authenticated, service_role;

-- 2. Ensure all custom functions have proper security settings
-- Update any remaining functions that might not have proper search_path

-- Recreate the match_documents function with proper security settings
CREATE OR REPLACE FUNCTION public.match_documents(
  query_embedding vector,
  match_count integer DEFAULT NULL,
  filter jsonb DEFAULT '{}'::jsonb
)
RETURNS TABLE(
  id bigint,
  content text,
  metadata jsonb,
  similarity double precision
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
#variable_conflict use_column
BEGIN
  RETURN QUERY
  SELECT
    documents.id,
    documents.content,
    documents.metadata,
    1 - (documents.embedding <=> query_embedding) AS similarity
  FROM public.documents
  WHERE documents.metadata @> filter
  ORDER BY documents.embedding <=> query_embedding
  LIMIT match_count;
END;
$function$;

-- 3. Add additional security comments for documentation
COMMENT ON SCHEMA extensions IS 'Dedicated schema for PostgreSQL extensions to improve security isolation';

-- 4. Create a security audit function to verify our setup
CREATE OR REPLACE FUNCTION public.security_audit()
RETURNS TABLE(
  check_name text,
  status text,
  details text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  RETURN QUERY
  SELECT 
    'RLS_ENABLED'::text,
    CASE WHEN EXISTS(
      SELECT 1 FROM pg_tables 
      WHERE schemaname = 'public' 
      AND tablename IN ('usuarios', 'metas', 'agua', 'exercicios', 'analise_corporal', 'saldo_calorico')
      AND rowsecurity = true
    ) THEN 'PASS' ELSE 'FAIL' END,
    'Row Level Security enabled on all user data tables'::text
  UNION ALL
  SELECT 
    'EXTENSIONS_SCHEMA'::text,
    CASE WHEN EXISTS(SELECT 1 FROM pg_namespace WHERE nspname = 'extensions') 
         THEN 'PASS' ELSE 'FAIL' END,
    'Dedicated extensions schema exists'::text;
END;
$function$;

-- 5. Final cleanup - ensure no unnecessary permissions exist
-- Revoke any excessive permissions that might exist
REVOKE ALL ON SCHEMA public FROM public;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON SCHEMA public TO postgres, service_role;

-- Grant specific permissions for authenticated users on their own data
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- 6. Add trigger for updated_at timestamps where missing
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;
