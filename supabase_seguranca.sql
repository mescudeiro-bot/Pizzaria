-- Habilita RLS em todas as tabelas (caso ainda não estejam)
ALTER TABLE app_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE pedidos ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendas ENABLE ROW LEVEL SECURITY;

-- Limpa as políticas abertas antigas para trancar o banco
DROP POLICY IF EXISTS "Permitir tudo anon" ON app_state;
DROP POLICY IF EXISTS "Permitir tudo anon" ON pedidos;
DROP POLICY IF EXISTS "Permitir tudo anon" ON vendas;
DROP POLICY IF EXISTS "Public Access" ON app_state;
DROP POLICY IF EXISTS "Public Access" ON pedidos;
DROP POLICY IF EXISTS "Public Access" ON vendas;

-- ==========================
-- TABELA: app_state (Configurações, Cardápio, Perfis)
-- ==========================
-- 1. Qualquer um pode LER o cardápio e as configs públicas
CREATE POLICY "Anon read app_state" ON app_state FOR SELECT USING (true);

-- 2. Qualquer um pode SALVAR seu próprio perfil de cliente (usado no ClientMenu)
CREATE POLICY "Anon insert cliente" ON app_state FOR INSERT WITH CHECK (key LIKE 'bellacasa:cliente:%');
CREATE POLICY "Anon update cliente" ON app_state FOR UPDATE USING (key LIKE 'bellacasa:cliente:%') WITH CHECK (key LIKE 'bellacasa:cliente:%');

-- 3. APENAS ADMINISTRADORES LOGADOS podem modificar as configs e o menu
CREATE POLICY "Admin all app_state" ON app_state FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- ==========================
-- TABELA: pedidos (Fila Live)
-- ==========================
-- 1. Qualquer cliente na web pode ENVIAR um novo pedido
CREATE POLICY "Anon insert pedidos" ON pedidos FOR INSERT WITH CHECK (true);

-- 2. Apenas ADMINISTRADORES LOGADOS podem ver a fila de pedidos, atualizar status e excluir
CREATE POLICY "Admin all pedidos" ON pedidos FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- ==========================
-- TABELA: vendas (Histórico Financeiro)
-- ==========================
-- 1. Apenas ADMINISTRADORES LOGADOS podem ler, inserir e apagar o histórico
CREATE POLICY "Admin all vendas" ON vendas FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
