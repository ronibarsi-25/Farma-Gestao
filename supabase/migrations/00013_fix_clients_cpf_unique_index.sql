-- Drop the non-partial unique index that prevents multiple NULL cpf values
ALTER TABLE clients DROP CONSTRAINT IF EXISTS clients_cpf_key;
DROP INDEX IF EXISTS clients_cpf_key;

-- Keep only the partial unique index (cpf IS NOT NULL) - already exists as clients_cpf_unique
-- Verify: idx_clients_cpf is a plain btree for query speed, that's fine to keep