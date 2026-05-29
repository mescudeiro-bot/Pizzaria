CREATE TABLE vendas (
  id text PRIMARY KEY,
  data timestamp with time zone,
  cliente text,
  telefone text,
  pizzas jsonb,
  bebidas jsonb,
  total numeric,
  forma_pgto text,
  baixa_estoque jsonb
);

ALTER TABLE vendas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Permitir tudo anon" ON vendas FOR ALL USING (true) WITH CHECK (true);

ALTER PUBLICATION supabase_realtime ADD TABLE vendas;
