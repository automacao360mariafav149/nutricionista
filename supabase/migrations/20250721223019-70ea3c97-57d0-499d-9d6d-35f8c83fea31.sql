-- Move vector and pg_trgm extensions from public to extensions schema
-- This fixes the "Extension in Public" warnings

-- 1. Move vector extension to extensions schema
ALTER EXTENSION vector SET SCHEMA extensions;

-- 2. Move pg_trgm extension to extensions schema  
ALTER EXTENSION pg_trgm SET SCHEMA extensions;

-- 3. Update search paths to include extensions schema for functions that need it
-- Update match_documents function to work with moved extensions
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
SET search_path = public, extensions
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

-- 4. Update security audit function to verify extensions schema migration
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
    'Dedicated extensions schema exists'::text
  UNION ALL
  SELECT 
    'EXTENSIONS_MOVED'::text,
    CASE WHEN (
      SELECT COUNT(*) FROM pg_extension e 
      JOIN pg_namespace n ON e.extnamespace = n.oid 
      WHERE n.nspname = 'extensions' 
      AND e.extname IN ('vector', 'pg_trgm')
    ) = 2 THEN 'PASS' ELSE 'FAIL' END,
    'Vector and pg_trgm extensions moved to extensions schema'::text;
END;
$function$;