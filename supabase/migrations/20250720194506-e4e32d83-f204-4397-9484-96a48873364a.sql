-- Create a sequence for the tokens table id column
CREATE SEQUENCE IF NOT EXISTS tokens_id_seq;

-- Set the id column to use the sequence as default
ALTER TABLE public.tokens 
ALTER COLUMN id SET DEFAULT nextval('tokens_id_seq'::regclass);

-- Set the sequence to start from the current max id + 1
SELECT setval('tokens_id_seq', COALESCE((SELECT MAX(id) FROM tokens), 0) + 1, false);