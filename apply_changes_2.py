import re

with open('src/App.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

# ADD SysDialogs AT TOP
sys_dialogs_code = """
let _setGlobalDialog = null;

export const sysConfirm = (msg, onConfirm) => {
  if (_setGlobalDialog) _setGlobalDialog({ type: "confirm", msg, onConfirm });
  else if (window.confirm(msg)) onConfirm();
};

export const sysAlert = (msg) => {
  if (_setGlobalDialog) _setGlobalDialog({ type: "alert", msg });
  else window.alert(msg);
};

function SysDialogs() {
  const [dialog, setDialog] = useState(null);
  useEffect(() => { _setGlobalDialog = setDialog; }, []);

  if (!dialog) return null;
  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-6 no-print"
      style={{ background: "#1F1B17CC" }}>
      <div className="w-full max-w-sm flex flex-col shadow-2xl"
        style={{ background: T.paper, border: `1px solid ${T.brick}` }}>
        <div className="px-5 py-4">
          <div className="flex items-center gap-2 mb-3">
            {dialog.type === "alert" ? <AlertCircle size={16} style={{color: T.brick}}/> : <ShieldCheck size={16} style={{color: T.gold}}/>}
            <h3 className="font-serif text-lg leading-none" style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>
              {dialog.type === "alert" ? "Aviso" : "Confirmação"}
            </h3>
          </div>
          <p className="text-sm" style={{ color: T.inkSoft }}>{dialog.msg}</p>
        </div>
        <div className="px-5 py-3 flex items-center justify-end gap-2"
          style={{ borderTop: `1px solid ${T.border}`, background: T.paperDark }}>
          {dialog.type === "confirm" && (
            <Btn onClick={() => setDialog(null)} variant="ghost" size="sm">Cancelar</Btn>
          )}
          <Btn onClick={() => {
            if (dialog.type === "confirm" && dialog.onConfirm) dialog.onConfirm();
            setDialog(null);
          }} variant="primary" size="sm">OK</Btn>
        </div>
      </div>
    </div>
  );
}
"""

# Insert SysDialogs before `export default function App() {`
content = content.replace("export default function App() {", sys_dialogs_code + "\nexport default function App() {")

# In App, we need to render <SysDialogs />
# App return starts with:
#   return (
#     <div className="min-h-screen flex" style={{ background: T.paper }}>
#       <style>{`
app_return = '    <div className="min-h-screen flex" style={{ background: T.paper }}>\n      <style>{`'
app_return_new = '    <div className="min-h-screen flex" style={{ background: T.paper }}>\n      <SysDialogs />\n      <style>{`'
content = content.replace(app_return, app_return_new)


# REPLACE alerts and confirms
def replace_confirm(match):
    msg = match.group(1)
    return f"sysConfirm({msg}, () => {{"

# Fix simple inline if confirms
# `if (!confirm(`Remover ${nome}?`)) return;\n    const novos...`
# becomes `sysConfirm(`Remover ${nome}?`, () => {\n      const novos...`
content = re.sub(r'if\s*\(\!confirm\((.*?)\)\)\s*return;', r'sysConfirm(\1, () => {', content)
# We have to close the brackets manually. It's easier to manually replace the known instances.

replacements = {
    # 1. excluirPizza
    'if (confirm(`Excluir a pizza "${p.nome}"?`)) setPizzas(pizzas.filter((x) => x.id !== p.id));':
    'sysConfirm(`Excluir a pizza "${p.nome}"?`, () => setPizzas(pizzas.filter((x) => x.id !== p.id)));',

    # 2. salvarPizza / salvarReceita alerts
    'if (!p.nome.trim()) return alert("Dê um nome para a pizza.");': 'if (!p.nome.trim()) return sysAlert("Dê um nome para a pizza.");',
    'if (p.ingredientes.length === 0) return alert("Adicione ao menos um ingrediente.");': 'if (p.ingredientes.length === 0) return sysAlert("Adicione ao menos um ingrediente.");',

    # 3. removeConcorrente
    """  const removeConcorrente = (nome) => {
    if (!confirm(`Remover ${nome}?`)) return;
    const novos = { ...concorrentes[pz.id] };
    delete novos[nome];
    setConcorrentes({ ...concorrentes, [pz.id]: novos });
  };""": """  const removeConcorrente = (nome) => {
    sysConfirm(`Remover ${nome}?`, () => {
      const novos = { ...concorrentes[pz.id] };
      delete novos[nome];
      setConcorrentes({ ...concorrentes, [pz.id]: novos });
    });
  };""",

    # 4. excluirFornecedor
    """  const excluirFornecedor = (f) => {
    if (!confirm(`Remover ${f.nome}? Os preços cadastrados serão perdidos.`)) return;
    const novosFs = fornecedores.filter((x) => x.id !== f.id);
    setFornecedores(novosFs);
    const novasSels = { ...selecao };
    Object.keys(novasSels).forEach((k) => { if (novasSels[k] === f.id) delete novasSels[k]; });
    setSelecao(novasSels);
  };""": """  const excluirFornecedor = (f) => {
    sysConfirm(`Remover ${f.nome}? Os preços cadastrados serão perdidos.`, () => {
      const novosFs = fornecedores.filter((x) => x.id !== f.id);
      setFornecedores(novosFs);
      const novasSels = { ...selecao };
      Object.keys(novasSels).forEach((k) => { if (novasSels[k] === f.id) delete novasSels[k]; });
      setSelecao(novasSels);
    });
  };""",

    # 5. excluirInsumo
    """  const excluirInsumo = (ins) => {
    if (!confirm(`Excluir o insumo "${ins.nome}"?`)) return;
    setInsumos(insumos.filter((i) => i.id !== ins.id));
    const novosPrecos = { ...precos };
    delete novosPrecos[ins.id];
    setPrecos(novosPrecos);
    const novasSels = { ...selecao };
    delete novasSels[ins.id];
    setSelecao(novasSels);
  };""": """  const excluirInsumo = (ins) => {
    sysConfirm(`Excluir o insumo "${ins.nome}"?`, () => {
      setInsumos(insumos.filter((i) => i.id !== ins.id));
      const novosPrecos = { ...precos };
      delete novosPrecos[ins.id];
      setPrecos(novosPrecos);
      const novasSels = { ...selecao };
      delete novasSels[ins.id];
      setSelecao(novasSels);
    });
  };""",

    # 6. efetivarEstoque
    """  const efetivarEstoque = () => {
    if (!ultimaLista) return alert("Nenhuma lista de compras no histórico.");
    if (!confirm(`Adicionar as quantidades da lista "${ultimaLista.nome}" ao estoque atual?`)) return;
    const novoEstoque = { ...estoque };
    Object.entries(ultimaLista.porCategoria || {}).forEach(([cat, itens]) => {
      itens.forEach((it) => {
        if (!it.semPreco) {
          novoEstoque[it.insumoId] = (novoEstoque[it.insumoId] || 0) + it.qtd;
        }
      });
    });
    setEstoque(novoEstoque);
    alert("Estoque atualizado com sucesso!");
  };""": """  const efetivarEstoque = () => {
    if (!ultimaLista) return sysAlert("Nenhuma lista de compras no histórico.");
    sysConfirm(`Adicionar as quantidades da lista "${ultimaLista.nome}" ao estoque atual?`, () => {
      const novoEstoque = { ...estoque };
      Object.entries(ultimaLista.porCategoria || {}).forEach(([cat, itens]) => {
        itens.forEach((it) => {
          if (!it.semPreco) {
            novoEstoque[it.insumoId] = (novoEstoque[it.insumoId] || 0) + it.qtd;
          }
        });
      });
      setEstoque(novoEstoque);
      sysAlert("Estoque atualizado com sucesso!");
    });
  };""",

    # 7. zerarTudo
    'const zerarTudo = () => { if (confirm("Zerar todo o estoque?")) setEstoque({}); };':
    'const zerarTudo = () => { sysConfirm("Zerar todo o estoque?", () => setEstoque({})); };',

    # 8. salvarLista
    'if (totalPizzas === 0 && totalBebidas === 0) return alert("Defina quantitativos antes de salvar.");':
    'if (totalPizzas === 0 && totalBebidas === 0) return sysAlert("Defina quantitativos antes de salvar.");',

    # 9. excluirLista
    """  const excluirLista = (l) => {
    if (!confirm(`Excluir a lista "${l.nome}"?`)) return;
    setHistoricoListas(historicoListas.filter((x) => x.id !== l.id));
  };""": """  const excluirLista = (l) => {
    sysConfirm(`Excluir a lista "${l.nome}"?`, () => {
      setHistoricoListas(historicoListas.filter((x) => x.id !== l.id));
    });
  };""",

    # 10. clipboard
    '() => alert("Lista copiada para a área de transferência!"),': '() => sysAlert("Lista copiada para a área de transferência!"),',
    '() => alert("Não foi possível copiar. Use o botão Imprimir.")': '() => sysAlert("Não foi possível copiar. Use o botão Imprimir.")',

    # 11. Vendas
    'if (totQtd === 0) return alert("Adicione ao menos uma pizza ou bebida.");': 'if (totQtd === 0) return sysAlert("Adicione ao menos uma pizza ou bebida.");',

    """  const excluirVenda = (v) => {
    if (!confirm("Excluir esta venda? O estoque será restaurado.")) return;
    const novoEstoque = { ...estoque };
    Object.entries(v.consumoEstimado || {}).forEach(([id, q]) => {
      novoEstoque[id] = (novoEstoque[id] || 0) + q;
    });
    setEstoque(novoEstoque);
    setVendas(vendas.filter((x) => x.id !== v.id));
  };""": """  const excluirVenda = (v) => {
    sysConfirm("Excluir esta venda? O estoque será restaurado.", () => {
      const novoEstoque = { ...estoque };
      Object.entries(v.consumoEstimado || {}).forEach(([id, q]) => {
        novoEstoque[id] = (novoEstoque[id] || 0) + q;
      });
      setEstoque(novoEstoque);
      setVendas(vendas.filter((x) => x.id !== v.id));
    });
  };""",
}

for k, v in replacements.items():
    content = content.replace(k, v)

# Update Receitas-Mãe (Task 4)
# 1. Add excluirReceita and abrirNovaReceitaMae
receitas_functions = """  const salvarReceita = (r) => {
    if (!r.nome.trim()) return sysAlert("Dê um nome para a receita.");
    if (r.receita.ingredientes.length === 0) return sysAlert("Adicione ao menos um ingrediente.");
    if (r._novo) {
      const { _novo, ...rest } = r;
      setInsumos([...insumos, rest]);
      setPrecos({ ...precos, [rest.id]: {} });
    } else {
      setInsumos(insumos.map((i) => (i.id === r.id ? r : i)));
    }
    setEditando(null);
  };
  const excluirReceita = (r) => {
    sysConfirm(`Excluir a receita-mãe "${r.nome}"?`, () => {
      setInsumos(insumos.filter((i) => i.id !== r.id));
    });
  };
  const abrirNovaReceitaMae = () => {
    setEditando({
      id: uid("r"), nome: "", categoria: "Receitas-mãe", unidadeBase: "kg", isReceita: true,
      receita: { rendimento: 1, ingredientes: [], tempoPreparo: "", procedimento: "" },
      _novo: true
    });
    setTipo("receita");
  };"""

content = re.sub(r'  const salvarReceita = \(r\) => \{.*?setEditando\(null\);\n  \};', receitas_functions, content, flags=re.DOTALL)

# 2. Add buttons
receitas_mae_buttons_old = """                <div className="flex gap-2 mt-3">
                  <Btn onClick={() => editarReceita(r)} icon={Pencil} size="sm">Editar</Btn>
                </div>
              </Card>
            );
          })}
        </div>
      )}"""
receitas_mae_buttons_new = """                <div className="flex gap-2 mt-3">
                  <Btn onClick={() => editarReceita(r)} icon={Pencil} size="sm">Editar</Btn>
                  <Btn onClick={() => excluirReceita(r)} icon={Trash2} size="sm" variant="danger" />
                </div>
              </Card>
            );
          })}
          <button onClick={abrirNovaReceitaMae}
            className="border-2 border-dashed flex flex-col items-center justify-center py-12 transition-colors hover:bg-[#0001]"
            style={{ borderColor: T.border, color: T.inkSoft }}>
            <PlusCircle size={28} style={{ color: T.brick }} />
            <span className="mt-3 text-sm" style={{ fontFamily: "'Fraunces', serif", fontStyle: "italic" }}>
              Adicionar nova receita
            </span>
          </button>
        </div>
      )}"""
content = content.replace(receitas_mae_buttons_old, receitas_mae_buttons_new)

with open('src/App.jsx', 'w', encoding='utf-8') as f:
    f.write(content)

