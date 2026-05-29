import re

with open('src/App.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

replacements = {
    """  const removeFornecedor = (f) => {
    sysConfirm(`Remover ${f.nome}? Os preços cadastrados serão perdidos.`, () => {
    setFornecedores(fornecedores.filter((x) => x.id !== f.id));
    const novosPrecos = {};
    Object.entries(precos).forEach(([iid, cot]) => {
      const { [f.id]: _, ...resto } = cot;
      novosPrecos[iid] = resto;
    });
    setPrecos(novosPrecos);
    const novaSelecao = { ...selecao };
    Object.keys(novaSelecao).forEach((iid) => { if (novaSelecao[iid] === f.id) delete novaSelecao[iid]; });
    setSelecao(novaSelecao);
  };""": """  const removeFornecedor = (f) => {
    sysConfirm(`Remover ${f.nome}? Os preços cadastrados serão perdidos.`, () => {
      setFornecedores(fornecedores.filter((x) => x.id !== f.id));
      const novosPrecos = {};
      Object.entries(precos).forEach(([iid, cot]) => {
        const { [f.id]: _, ...resto } = cot;
        novosPrecos[iid] = resto;
      });
      setPrecos(novosPrecos);
      const novaSelecao = { ...selecao };
      Object.keys(novaSelecao).forEach((iid) => { if (novaSelecao[iid] === f.id) delete novaSelecao[iid]; });
      setSelecao(novaSelecao);
    });
  };""",

    """  const removeInsumo = (ins) => {
    sysConfirm(`Excluir o insumo "${ins.nome}"?`, () => {
    setInsumos(insumos.filter((i) => i.id !== ins.id));
    const novosPrecos = { ...precos };
    delete novosPrecos[ins.id];
    setPrecos(novosPrecos);
    const novasSels = { ...selecao };
    delete novasSels[ins.id];
    setSelecao(novasSels);
  };""": """  const removeInsumo = (ins) => {
    sysConfirm(`Excluir o insumo "${ins.nome}"?`, () => {
      setInsumos(insumos.filter((i) => i.id !== ins.id));
      const novosPrecos = { ...precos };
      delete novosPrecos[ins.id];
      setPrecos(novosPrecos);
      const novasSels = { ...selecao };
      delete novasSels[ins.id];
      setSelecao(novasSels);
    });
  };"""
}

for k, v in replacements.items():
    content = content.replace(k, v)

with open('src/App.jsx', 'w', encoding='utf-8') as f:
    f.write(content)
