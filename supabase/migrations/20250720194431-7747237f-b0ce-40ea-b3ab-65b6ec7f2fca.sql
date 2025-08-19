-- Fix the tokens table by adding a default value to the id column
ALTER TABLE public.tokens 
ALTER COLUMN id SET DEFAULT nextval('tokens_id_seq'::regclass);