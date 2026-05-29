CREATE TABLE pedidos (
  id text PRIMARY KEY,
  created_at timestamp with time zone DEFAULT now(),
  cliente text,
  telefone text,
  endereco jsonb,
  itens jsonb,
  subtotal numeric,
  taxa_entrega numeric,
  total numeric,
  pagamento text,
  status text DEFAULT 'NOVO',
  baixa_estoque jsonb
);

-- Desabilita RLS temporariamente para facilitar o desenvolvimento com a chave anon
-- (Em um ambiente de produção real, as políticas de segurança devem ser configuradas)
ALTER TABLE pedidos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Permitir tudo anon" ON pedidos FOR ALL USING (true) WITH CHECK (true);

-- Ativar o realtime para a tabela pedidos, garantindo que o painel receba atualizações instantâneas
ALTER PUBLICATION supabase_realtime ADD TABLE pedidos;
