ALTER TABLE public.atendimentos
  ADD COLUMN IF NOT EXISTS valor_cancelamento numeric(12, 2) NOT NULL DEFAULT 0
  CHECK (valor_cancelamento >= 0);
