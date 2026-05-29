import re

with open('src/App.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

replacements = {
    """  const removeConcorrente = (nome) => {
    sysConfirm(`Remover ${nome}?`, () => {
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

    """  const excluirFornecedor = (f) => {
    sysConfirm(`Remover ${f.nome}? Os preços cadastrados serão perdidos.`, () => {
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

    """  const excluirInsumo = (ins) => {
    sysConfirm(`Excluir o insumo "${ins.nome}"?`, () => {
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

    """  const efetivarEstoque = () => {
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

    """  const excluirVenda = (v) => {
    sysConfirm("Excluir esta venda? O estoque será restaurado.", () => {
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
  };"""
}

for k, v in replacements.items():
    content = content.replace(k, v)

with open('src/App.jsx', 'w', encoding='utf-8') as f:
    f.write(content)

