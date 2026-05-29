/* ============================================================================
   BELLA CASA — Gestor de Pizzaria
   Single-file React app. Stack: React 18 + recharts + lucide-react + Tailwind.
   Persistência via window.storage do artifact.
============================================================================ */

import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts";
import {
  LayoutDashboard, ChefHat, BarChart3, Package, Boxes, ShoppingCart,
  Receipt, Calculator, Flame, TrendingUp, TrendingDown, Wheat, Beef, Milk,
  GlassWater, Sprout, Box, ChevronRight, Minus, Plus, RefreshCw, AlertCircle,
  ShieldCheck, Pencil, Copy, Trash2, Save, X, Search, Printer,
  History, Check, Star, ArrowUpFromLine, ArrowDownToLine, Store,
  PlusCircle, Eye, Sparkles, ClipboardCopy, Smartphone, Image as ImageIcon, MapPin, UploadCloud, Settings, LogOut, Key
} from "lucide-react";
import demoVendasData from './demoVendas.json';

const T = {
  paper: "#FAF5EB", paperDark: "#F0E6D2", paperWarm: "#F7E8C7",
  ink: "#1F1B17", inkSoft: "#3D362E",
  brick: "#B84C3A", brickDark: "#8B3526",
  olive: "#5A6B3A", oliveDark: "#3D4A2F",
  gold: "#C9A961", goldDark: "#8B6F2E",
  cream: "#E8D5A8", smoke: "#D9CDB8", border: "#D4C5A8",
};

const PALETA_PIZZA = [T.brick, T.olive, T.gold, T.oliveDark, T.brickDark, T.goldDark, "#9C3A2E", "#8B6F2E", "#3D4A2F"];

const uid = (prefix = "id") => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const round2 = (val) => typeof val === "number" ? Math.round(val * 100) / 100 : val;

const fmtBRL = (v) =>
  typeof v === "number" && !isNaN(v) ? v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "—";

const fmtN = (v, d = 0) => (typeof v === "number" && !isNaN(v) ? v.toFixed(d).replace(".", ",") : "—");

const processImageFile = (file) => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const MAX = 600;
        if (width > height) {
          if (width > MAX) { height *= MAX / width; width = MAX; }
        } else {
          if (height > MAX) { width *= MAX / height; height = MAX; }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
};

const ImageUploader = ({ fotoUrl, onUpload }) => {
  const fileInputRef = React.useRef(null);

  const handleFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const base64 = await processImageFile(file);
    onUpload(base64);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div 
      className="flex items-center gap-2 mt-2 pt-2 border-t relative cursor-pointer opacity-80 hover:opacity-100 transition-opacity" 
      style={{ borderColor: T.border + "50" }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
    >
      <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={e => handleFile(e.target.files[0])} />
      <ImageIcon size={12} style={{ color: T.inkSoft }} />
      <input type="text" readOnly value={fotoUrl?.startsWith('data:') ? 'Imagem salva (clique/arraste para trocar)' : (fotoUrl || '')} placeholder="Clique ou arraste uma foto aqui" className="flex-1 px-2 py-1 border text-[10px] rounded bg-transparent pointer-events-none" style={{ borderColor: T.border }} />
    </div>
  );
};

function formatarQtd(qtd, unidade) {
  if (qtd == null || isNaN(qtd)) return "—";
  if (unidade === "un") {
    return `${Number(qtd).toFixed(2).replace(/\.?0+$/, "")} un`;
  }
  if (qtd >= 1) return `${Number(qtd).toFixed(2).replace(".", ",").replace(/\.?0+$/, "")} kg`;
  if (qtd >= 0.001) return `${Number(qtd * 1000).toFixed(2).replace(".", ",").replace(/\.?0+$/, "")} g`;
  return `${Number(qtd * 1000000).toFixed(2).replace(".", ",").replace(/\.?0+$/, "")} mg`;
}

function classificarCMV(pct) {
  if (pct == null || isNaN(pct)) return { cor: T.smoke, label: "—", faixa: "" };
  if (pct <= 30) return { cor: T.olive, label: "Saudável", faixa: "≤ 30%" };
  if (pct <= 35) return { cor: T.gold, label: "Atenção", faixa: "31–35%" };
  return { cor: T.brick, label: "Crítico", faixa: "> 35%" };
}

const hoje = () => new Date().toISOString().slice(0, 10);
const dataLegivel = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
};

const FORNECEDORES_INICIAIS = [
  { id: "f-atacadao", nome: "Atacadão Local" },
  { id: "f-assai", nome: "Assaí" },
  { id: "f-sacolao", nome: "Sacolão Central" },
  { id: "f-bragion", nome: "Supermercado Bragion" },
  { id: "f-gpt", nome: "Chat GPT" },
];

const CATEGORIAS = [
  "Receitas-mãe", "Base (massa e estrutura)", "Molhos e bases",
  "Queijos e laticínios", "Carnes e proteínas", "Legumes e complementos",
  "Bebidas", "Consumíveis operacionais", "Consumíveis de vendas",
];

const _INSUMOS_RAW = [
  { id: "r-massa-01", nome: "MASSA-01", cat: "Receitas-mãe", u: "kg", receita: { rendimento: 1.53, ingredientes: [
      { id: "i-farinha-1", qtd: 1 }, { id: "i-agua", qtd: 0.65 },
      { id: "i-sal", qtd: 0.032 }, { id: "i-ferm-bio", qtd: 0.003 },
    ]}},
  { id: "r-molho-01", nome: "MOLHO TOMATE-01", cat: "Receitas-mãe", u: "kg", receita: { rendimento: 0.74, ingredientes: [
      { id: "i-tomate", qtd: 0.72 }, { id: "i-tomate-pelado", qtd: 0.4 },
      { id: "i-cenoura", qtd: 0.06 }, { id: "i-sal", qtd: 0.0015 },
      { id: "i-acucar", qtd: 0.001 }, { id: "i-louro", qtd: 0.006 },
      { id: "i-alecrim", qtd: 0.00025 }, { id: "i-extrato-tomate", qtd: 0.0675 },
    ]}},
  { id: "r-frango-01", nome: "FRANGO DESFIADO-01", cat: "Receitas-mãe", u: "kg", receita: { rendimento: 0.6, ingredientes: [
      { id: "i-frango", qtd: 1 }, { id: "i-sal", qtd: 0.0015 },
      { id: "i-curcuma", qtd: 0.005 }, { id: "i-paprica", qtd: 0.005 },
      { id: "i-louro", qtd: 0.003 }, { id: "i-azeite", qtd: 0.03 },
    ]}},
  { id: "i-farinha-1", nome: "Farinha de trigo 1", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 4.4 } },
  { id: "i-farinha-00", nome: "Farinha de trigo 00", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 11 } },
  { id: "i-semolina", nome: "Semolina", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 8 } },
  { id: "i-agua", nome: "Água", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 0.01 } },
  { id: "i-ferm-bio", nome: "Fermento biológico", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 36 } },
  { id: "i-ferm-seco", nome: "Fermento seco", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 60 } },
  { id: "i-sal", nome: "Sal", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 3 } },
  { id: "i-acucar", nome: "Açúcar", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 4.5 } },
  { id: "i-azeite", nome: "Azeite", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 70 } },
  { id: "i-oleo", nome: "Óleo", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 7.78 } },
  { id: "i-tomate", nome: "Tomate", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 5 } },
  { id: "i-cenoura", nome: "Cenoura", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 4 } },
  { id: "i-tomate-cereja", nome: "Tomate cereja", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 8 } },
  { id: "i-tomate-pelado", nome: "Tomate pelado", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 10 } },
  { id: "i-extrato-tomate", nome: "Extrato de tomate", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 9 } },
  { id: "i-oregano", nome: "Orégano seco", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 60 } },
  { id: "i-manjericao", nome: "Manjericão fresco", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 40 } },
  { id: "i-louro", nome: "Folha de louro", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 100 } },
  { id: "i-alecrim", nome: "Alecrim", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 40 } },
  { id: "i-paprica", nome: "Páprica defumada", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 120 } },
  { id: "i-curcuma", nome: "Cúrcuma", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 120 } },
  { id: "i-azeitona", nome: "Azeitona", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 15 } },
  { id: "i-mucarela", nome: "Muçarela", cat: "Queijos e laticínios", u: "kg", precos: { "f-atacadao": 30 } },
  { id: "i-mucarela-fresca", nome: "Muçarela fresca", cat: "Queijos e laticínios", u: "kg", precos: { "f-atacadao": 37.5 } },
  { id: "i-parmesao", nome: "Parmesão ralado", cat: "Queijos e laticínios", u: "kg", precos: { "f-atacadao": 55 } },
  { id: "i-catupiry", nome: "Catupiri", cat: "Queijos e laticínios", u: "kg", precos: { "f-atacadao": 30 } },
  { id: "i-calabresa", nome: "Calabresa", cat: "Carnes e proteínas", u: "kg", precos: { "f-atacadao": 22 } },
  { id: "i-pepperoni", nome: "Pepperoni", cat: "Carnes e proteínas", u: "kg", precos: { "f-atacadao": 45 } },
  { id: "i-frango", nome: "Frango", cat: "Carnes e proteínas", u: "kg", precos: { "f-atacadao": 12 } },
  { id: "i-presunto", nome: "Presunto", cat: "Carnes e proteínas", u: "kg", precos: { "f-atacadao": 22 } },
  { id: "i-bacon", nome: "Bacon", cat: "Carnes e proteínas", u: "kg", precos: { "f-atacadao": 28 } },
  { id: "i-ovo", nome: "Ovo", cat: "Carnes e proteínas", u: "un", precos: { "f-atacadao": 0.83 } },
  { id: "i-cebola", nome: "Cebola", cat: "Legumes e complementos", u: "kg", precos: { "f-atacadao": 4 } },
  { id: "i-brocolis", nome: "Brócolis", cat: "Legumes e complementos", u: "kg", precos: { "f-atacadao": 7 } },
  { id: "i-ervilha", nome: "Ervilha", cat: "Legumes e complementos", u: "kg", precos: { "f-atacadao": 20 } },
  { id: "i-alho-frito", nome: "Alho frito", cat: "Legumes e complementos", u: "kg", precos: { "f-atacadao": 20 } },
  { id: "b-agua-500", nome: "Água 500ml", cat: "Bebidas", u: "un", precoVenda: 4, precos: { "f-atacadao": 0.83 } },
  { id: "b-agua-gas-500", nome: "Água com gás 500ml", cat: "Bebidas", u: "un", precoVenda: 5, precos: { "f-atacadao": 1.17 } },
  { id: "b-coca-lata", nome: "Coca lata", cat: "Bebidas", u: "un", precoVenda: 10, precos: { "f-atacadao": 4.5 } },
  { id: "b-coca-zero-lata", nome: "Coca zero lata", cat: "Bebidas", u: "un", precoVenda: 10, precos: { "f-atacadao": 4.5 } },
  { id: "b-coca-600", nome: "Coca 600ml", cat: "Bebidas", u: "un", precoVenda: 12, precos: { "f-atacadao": 5.5 } },
  { id: "b-coca-zero-600", nome: "Coca zero 600ml", cat: "Bebidas", u: "un", precoVenda: 12, precos: { "f-atacadao": 5.5 } },
  { id: "b-guarana-600", nome: "Guaraná 600ml", cat: "Bebidas", u: "un", precoVenda: 11, precos: { "f-atacadao": 5 } },
  { id: "b-coca-2l", nome: "Coca 2L", cat: "Bebidas", u: "un", precoVenda: 25, precos: { "f-atacadao": 9.5 } },
  { id: "b-guarana-2l", nome: "Guaraná 2L", cat: "Bebidas", u: "un", precoVenda: 20, precos: { "f-atacadao": 8.5 } },
  { id: "c-caixa-pizza", nome: "Caixa de pizza", cat: "Consumíveis de vendas", u: "un", precos: { "f-atacadao": 2.5 } },
  { id: "c-sacola", nome: "Sacola", cat: "Consumíveis de vendas", u: "un", precos: { "f-atacadao": 0.5 } },
  { id: "c-embalagem-fogazza", nome: "Embalagem fogazza", cat: "Consumíveis de vendas", u: "un", precos: { "f-atacadao": 0.8 } },
  { id: "co-papel-manteiga", nome: "Papel manteiga", cat: "Consumíveis operacionais", u: "un", precos: { "f-atacadao": 20 } },
  { id: "co-papel-toalha", nome: "Papel toalha", cat: "Consumíveis operacionais", u: "un", precos: { "f-atacadao": 2 } },
  { id: "co-luvas", nome: "Luvas descartáveis", cat: "Consumíveis operacionais", u: "un", precos: { "f-atacadao": 0.25 } },
  { id: "co-sacos-lixo", nome: "Sacos de lixo", cat: "Consumíveis operacionais", u: "un", precos: { "f-atacadao": 15 } },
  { id: "co-detergente", nome: "Detergente", cat: "Consumíveis operacionais", u: "un", precos: { "f-atacadao": 3 } },
  { id: "co-esponja", nome: "Esponja", cat: "Consumíveis operacionais", u: "un", precos: { "f-atacadao": 2.5 } },
  { id: "co-alcool", nome: "Álcool 70%", cat: "Consumíveis operacionais", u: "un", precos: { "f-atacadao": 8 } },
  { id: "co-veja", nome: "Veja multiuso", cat: "Consumíveis operacionais", u: "un", precos: { "f-atacadao": 10 } },
  { id: "co-gas", nome: "Gás P13", cat: "Consumíveis operacionais", u: "un", precos: { "f-atacadao": 100 } },
];

function construirEstadoInicial() {
  const insumos = _INSUMOS_RAW.map((r) => ({
    id: r.id, nome: r.nome, categoria: r.cat, unidadeBase: r.u,
    isReceita: !!r.receita, receita: r.receita || null,
    precoVenda: r.precoVenda || null,
  }));
  const precos = {};
  const selecao = {};
  _INSUMOS_RAW.forEach((r) => {
    if (r.precos) {
      precos[r.id] = { ...r.precos };
      const fornecedores = Object.keys(r.precos).filter((f) => r.precos[f] != null);
      if (fornecedores.length > 0) selecao[r.id] = fornecedores[0];
    }
  });
  return { insumos, precos, selecao };
}

const PIZZAS_INICIAIS = [
  { id: "p-mucarela", nome: "Muçarela", cor: T.brick, precoVenda: 37,
    ingredientes: [
      { insumoId: "r-massa-01", qtd: 0.27 }, { insumoId: "r-molho-01", qtd: 0.09 },
      { insumoId: "i-mucarela", qtd: 0.12 }, { insumoId: "i-mucarela-fresca", qtd: 0.08 },
      { insumoId: "i-tomate", qtd: 0.08 }, { insumoId: "i-oregano", qtd: 0.001 },
      { insumoId: "i-azeite", qtd: 0.003 }, { insumoId: "i-azeitona", qtd: 0.012 },
      { insumoId: "i-semolina", qtd: 0.01 },
    ]},
  { id: "p-marguerita", nome: "Marguerita", cor: T.olive, precoVenda: 40,
    ingredientes: [
      { insumoId: "r-massa-01", qtd: 0.27 }, { insumoId: "r-molho-01", qtd: 0.09 },
      { insumoId: "i-mucarela", qtd: 0.12 }, { insumoId: "i-mucarela-fresca", qtd: 0.08 },
      { insumoId: "i-tomate-cereja", qtd: 0.08 }, { insumoId: "i-manjericao", qtd: 0.003 },
      { insumoId: "i-azeite", qtd: 0.003 }, { insumoId: "i-semolina", qtd: 0.01 },
    ]},
  { id: "p-calab-acebol", nome: "Calabresa Acebolada", cor: "#9C3A2E", precoVenda: 37,
    ingredientes: [
      { insumoId: "r-massa-01", qtd: 0.27 }, { insumoId: "r-molho-01", qtd: 0.09 },
      { insumoId: "i-mucarela", qtd: 0.12 }, { insumoId: "i-calabresa", qtd: 0.16 },
      { insumoId: "i-cebola", qtd: 0.08 }, { insumoId: "i-oregano", qtd: 0.001 },
      { insumoId: "i-azeite", qtd: 0.003 }, { insumoId: "i-azeitona", qtd: 0.012 },
      { insumoId: "i-semolina", qtd: 0.01 },
    ]},
  { id: "p-calab-catup", nome: "Calabresa Catupiry", cor: T.gold, precoVenda: 42,
    ingredientes: [
      { insumoId: "r-massa-01", qtd: 0.27 }, { insumoId: "r-molho-01", qtd: 0.09 },
      { insumoId: "i-mucarela", qtd: 0.1 }, { insumoId: "i-catupiry", qtd: 0.1 },
      { insumoId: "i-calabresa", qtd: 0.13 }, { insumoId: "i-cebola", qtd: 0.03 },
      { insumoId: "i-oregano", qtd: 0.001 }, { insumoId: "i-azeite", qtd: 0.003 },
      { insumoId: "i-azeitona", qtd: 0.012 }, { insumoId: "i-semolina", qtd: 0.01 },
    ]},
  { id: "p-frango-catup", nome: "Frango Catupiry", cor: "#8B6F2E", precoVenda: 50,
    ingredientes: [
      { insumoId: "r-massa-01", qtd: 0.27 }, { insumoId: "r-molho-01", qtd: 0.09 },
      { insumoId: "r-frango-01", qtd: 0.15 }, { insumoId: "i-mucarela", qtd: 0.12 },
      { insumoId: "i-catupiry", qtd: 0.12 }, { insumoId: "i-oregano", qtd: 0.001 },
      { insumoId: "i-azeite", qtd: 0.003 }, { insumoId: "i-azeitona", qtd: 0.012 },
      { insumoId: "i-semolina", qtd: 0.01 },
    ]},
  { id: "p-portuguesa", nome: "Portuguesa", cor: "#3D4A2F", precoVenda: 42,
    ingredientes: [
      { insumoId: "r-massa-01", qtd: 0.27 }, { insumoId: "r-molho-01", qtd: 0.09 },
      { insumoId: "i-presunto", qtd: 0.1 }, { insumoId: "i-mucarela", qtd: 0.1 },
      { insumoId: "i-mucarela-fresca", qtd: 0.06 }, { insumoId: "i-ovo", qtd: 1 },
      { insumoId: "i-cebola", qtd: 0.03 }, { insumoId: "i-ervilha", qtd: 0.03 },
      { insumoId: "i-oregano", qtd: 0.001 }, { insumoId: "i-azeite", qtd: 0.003 },
      { insumoId: "i-azeitona", qtd: 0.012 }, { insumoId: "i-semolina", qtd: 0.01 },
    ]},
];

const CONCORRENTES_INICIAIS = {
  "p-mucarela": { Juliano: 41, Rafa: 52, Villa: 71, "Gula Gula": 52, Magazzo: 50 },
  "p-marguerita": { Juliano: 41, Rafa: 52, Villa: 71, "Gula Gula": 52, Magazzo: 50 },
  "p-calab-acebol": { Juliano: 43, Rafa: 52, Villa: 71, "Gula Gula": 52, Magazzo: 50 },
  "p-calab-catup": { Juliano: 49, Rafa: 64, Villa: 91, "Gula Gula": 58, Magazzo: 50 },
  "p-frango-catup": { Juliano: 50, Rafa: 52, Villa: 78, "Gula Gula": 52, Magazzo: 50 },
  "p-portuguesa": { Juliano: 43, Rafa: 52, Villa: 82, "Gula Gula": 52, Magazzo: 50 },
};

const QTD_SEMANAL_DEFAULT = {
  "p-mucarela": 15, "p-marguerita": 13, "p-calab-acebol": 13,
  "p-calab-catup": 6, "p-frango-catup": 9, "p-portuguesa": 6,
};
const QTD_BEBIDAS_DEFAULT = {
  "b-coca-lata": 6, "b-coca-zero-lata": 5, "b-coca-2l": 8,
  "b-guarana-2l": 6, "b-agua-500": 4, "b-agua-gas-500": 3,
};

const CONFIG_FINANCEIRO_DEFAULT = {
  pzDia: 15, funcSem: 4, funcMes: 4,
  energia: 200, agua: 80, telefone: 60, contador: 120, mei: 75, alvara: 50, licencas: 40, aluguel: 500,
  limpeza: 80, prodProducao: 100, manutencao: 80, perdas: 100,
  taxaEntrega: 10, pzEntrega: 2, taxaMaquininha: 3.5,
  fornoConstante: 0.25, fornoInicial: 0.5, fornoTempoPre: 0.42, fornoDiasPre: 16, fornoTempoProd: 6,
  fogaoConsumo: 0.15, fogaoTempoProd: 1, fogaoDiasUso: 16, gasBotijaoPreco: 100
};

function precoDoInsumo(insumoId, selecao, precos) {
  const f = selecao[insumoId];
  if (!f) return null;
  const p = precos[insumoId]?.[f];
  return typeof p === "number" ? p : null;
}

function menorPreco(insumoId, precos) {
  const cot = precos[insumoId] || {};
  let melhor = null;
  Object.entries(cot).forEach(([fid, v]) => {
    if (typeof v === "number" && (melhor === null || v < melhor.preco)) {
      melhor = { preco: v, fornecedorId: fid };
    }
  });
  return melhor;
}

function custoUnitInsumo(insumoId, insumos, selecao, precos, _seen = new Set()) {
  if (_seen.has(insumoId)) return 0;
  _seen.add(insumoId);
  const insumo = insumos.find((i) => i.id === insumoId);
  if (!insumo) return 0;
  if (insumo.isReceita && insumo.receita) {
    let total = 0;
    insumo.receita.ingredientes.forEach((ing) => {
      total += ing.qtd * custoUnitInsumo(ing.id, insumos, selecao, precos, _seen);
    });
    return insumo.receita.rendimento > 0 ? total / insumo.receita.rendimento : 0;
  }
  return precoDoInsumo(insumoId, selecao, precos) || 0;
}

function custoPizza(pizza, insumos, selecao, precos) {
  let total = 0;
  pizza.ingredientes.forEach((ing) => {
    total += ing.qtd * custoUnitInsumo(ing.insumoId, insumos, selecao, precos);
  });
  return total;
}

function expandir(insumoId, qtd, insumos, acc, estoqueLocal = null) {
  const insumo = insumos.find((i) => i.id === insumoId);
  if (!insumo) return;
  if (insumo.isReceita && insumo.receita) {
    if (estoqueLocal) {
      const disponivel = estoqueLocal[insumoId] || 0;
      const deduzidoAteAgora = acc[insumoId] || 0;
      const realDisponivel = Math.max(0, disponivel - deduzidoAteAgora);
      
      if (realDisponivel >= qtd) {
        acc[insumoId] = (acc[insumoId] || 0) + qtd;
      } else {
        if (realDisponivel > 0) {
          acc[insumoId] = (acc[insumoId] || 0) + realDisponivel;
          const fator = (qtd - realDisponivel) / insumo.receita.rendimento;
          insumo.receita.ingredientes.forEach((ing) => {
            expandir(ing.id || ing.insumoId, ing.qtd * fator, insumos, acc, estoqueLocal);
          });
        } else {
          const fator = qtd / insumo.receita.rendimento;
          insumo.receita.ingredientes.forEach((ing) => {
            expandir(ing.id || ing.insumoId, ing.qtd * fator, insumos, acc, estoqueLocal);
          });
        }
      }
    } else {
      const fator = qtd / insumo.receita.rendimento;
      insumo.receita.ingredientes.forEach((ing) => {
        expandir(ing.id || ing.insumoId, ing.qtd * fator, insumos, acc);
      });
    }
  } else {
    acc[insumoId] = round2((acc[insumoId] || 0) + qtd);
  }
}

function calcularNecessidades(qtdSemanal, qtdBebidas, pizzas, insumos) {
  const acc = {};
  pizzas.forEach((p) => {
    const q = qtdSemanal[p.id] || 0;
    if (q === 0) return;
    p.ingredientes.forEach((ing) => expandir(ing.insumoId, ing.qtd * q, insumos, acc));
  });
  Object.entries(qtdBebidas).forEach(([id, q]) => {
    if (q > 0) acc[id] = (acc[id] || 0) + q;
  });
  const totalPizzas = Object.values(qtdSemanal).reduce((a, b) => a + (b || 0), 0);
  if (totalPizzas > 0) {
    acc["c-caixa-pizza"] = (acc["c-caixa-pizza"] || 0) + totalPizzas;
    acc["c-sacola"] = (acc["c-sacola"] || 0) + totalPizzas;
  }
  return acc;
}

function montarListaPorCategoria(necessidades, insumos, selecao, precos, fornecedores) {
  const porCat = {};
  Object.entries(necessidades).forEach(([id, qtd]) => {
    if (qtd < 0.0001) return;
    const ins = insumos.find((i) => i.id === id);
    if (!ins) return;
    const precoUn = precoDoInsumo(id, selecao, precos);
    const custo = precoUn != null ? precoUn * qtd : null;
    const forn = selecao[id] ? fornecedores.find((f) => f.id === selecao[id]) : null;
    if (!porCat[ins.categoria]) porCat[ins.categoria] = { itens: [], total: 0, parcial: false };
    porCat[ins.categoria].itens.push({
      insumoId: id, nome: ins.nome, unidade: ins.unidadeBase,
      qtd, precoUn, custo, fornecedorId: selecao[id] || null,
      fornecedorNome: forn?.nome || null, semPreco: precoUn == null,
    });
    if (custo != null) porCat[ins.categoria].total += custo;
    if (precoUn == null) porCat[ins.categoria].parcial = true;
  });
  Object.values(porCat).forEach((c) => c.itens.sort((a, b) => (b.custo || 0) - (a.custo || 0)));
  return porCat;
}

import { supabase } from './supabase';

export function usePersistedState(key, initial) {
  const [val, setVal] = useState(() => {
    try {
      const cached = localStorage.getItem(key);
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return initial;
  });
  const loadedRef = useRef(false);
  const skipFirstSaveRef = useRef(true);
  const lastUpdateRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase.from('app_state').select('value').eq('key', key).maybeSingle();
        
        if (!cancelled && data && data.value) {
          setVal(prev => {
             const isDiff = JSON.stringify(prev) !== JSON.stringify(data.value);
             if (isDiff) {
                 try { localStorage.setItem(key, JSON.stringify(data.value)); } catch(e){}
                 return data.value;
             }
             return prev;
          });
        } else if (!cancelled && (!data || error)) {
          await supabase.from('app_state').upsert({ key, value: val });
        }
      } catch (e) {
      } finally { 
        if (!cancelled) loadedRef.current = true; 
      }
    })();

    const channel = supabase.channel(`app_state_${key}_${uid()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_state', filter: `key=eq.${key}` }, (payload) => {
         if (payload.new && payload.new.value) {
           if (Date.now() - lastUpdateRef.current < 3000) return;
           skipFirstSaveRef.current = true;
           setVal(payload.new.value);
           try { localStorage.setItem(key, JSON.stringify(payload.new.value)); } catch(e){}
         }
      })
      .subscribe();

    return () => { 
      cancelled = true; 
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    if (!loadedRef.current) return;
    if (skipFirstSaveRef.current) { skipFirstSaveRef.current = false; return; }
    
    lastUpdateRef.current = Date.now();
    
    const timeoutId = setTimeout(() => {
      try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
      supabase.from('app_state').upsert({ key, value: val }).then(({ error }) => {
        if (error) console.error("Erro ao salvar no Supabase:", error);
      });
    }, 600);

    return () => clearTimeout(timeoutId);
  }, [key, val]);

  return [val, setVal];
}

/* ============================================================================
   PRIMITIVES
============================================================================ */

const Ornament = ({ className = "" }) => (
  <svg width="40" height="10" viewBox="0 0 40 10" className={className}>
    <path d="M0 5 L15 5 M25 5 L40 5 M20 5 m-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0"
      stroke="currentColor" strokeWidth="0.8" fill="none" />
  </svg>
);

const SectionTitle = ({ kicker, title, subtitle, action }) => (
  <div className="mb-8 flex items-end justify-between gap-6 no-print">
    <div>
      {kicker && (
        <div className="flex items-center gap-3 mb-2 text-[11px] tracking-[0.3em] uppercase" style={{ color: T.brick }}>
          <span>{kicker}</span><Ornament />
        </div>
      )}
      <h1 className="font-serif text-5xl leading-[1] mb-2"
        style={{ color: T.ink, fontFamily: "'Fraunces', Georgia, serif", fontWeight: 400 }}>
        {title}
      </h1>
      {subtitle && (
        <p className="text-sm italic" style={{ color: T.inkSoft, fontFamily: "'Fraunces', serif" }}>
          {subtitle}
        </p>
      )}
    </div>
    {action && <div>{action}</div>}
  </div>
);

const Stat = ({ label, value, sub, accent, trend }) => (
  <div className="relative p-6 border h-full" style={{ borderColor: T.border, background: T.paper }}>
    <div className="absolute top-0 left-0 w-8 h-px" style={{ background: accent || T.brick }} />
    <div className="text-[10px] tracking-[0.25em] uppercase mb-3" style={{ color: T.inkSoft }}>{label}</div>
    <div className="font-serif text-3xl leading-none" style={{ color: T.ink, fontFamily: "'Fraunces', serif", fontWeight: 400 }}>
      {value}
    </div>
    {sub && (
      <div className="mt-2 flex items-center gap-1 text-xs" style={{ color: T.inkSoft }}>
        {trend === "up" && <TrendingUp size={12} style={{ color: T.olive }} />}
        {trend === "down" && <TrendingDown size={12} style={{ color: T.brick }} />}
        <span>{sub}</span>
      </div>
    )}
  </div>
);

const Card = ({ children, className = "", style = {} }) => (
  <div className={`border ${className}`} style={{ borderColor: T.border, background: T.paper, ...style }}>
    {children}
  </div>
);

const Pill = ({ children, color = T.olive }) => (
  <span className="inline-block px-2 py-0.5 text-[10px] tracking-wider uppercase"
    style={{ background: color + "20", color, border: `1px solid ${color}40` }}>
    {children}
  </span>
);

const Stepper = ({ value, onChange, max = 999, color = T.brick, size = "md" }) => {
  const h = size === "sm" ? "h-7" : "h-8";
  const w = size === "sm" ? "w-6" : "w-7";
  const iw = size === "sm" ? "w-10" : "w-12";
  return (
    <div className={`inline-flex items-stretch border ${h}`} style={{ borderColor: T.border, background: T.paper }}>
      <button onClick={() => onChange(Math.max(0, (value || 0) - 1))}
        className={`${w} flex items-center justify-center transition-colors hover:bg-[#0001]`}
        style={{ borderRight: `1px solid ${T.border}` }}>
        <Minus size={11} style={{ color: T.inkSoft }} />
      </button>
      <input type="number" value={value || 0}
        onChange={(e) => onChange(Math.max(0, Math.min(max, parseInt(e.target.value) || 0)))}
        className={`${iw} text-center text-sm outline-none bg-transparent`}
        style={{ color: T.ink, fontFamily: "'Fraunces', serif" }} />
      <button onClick={() => onChange(Math.min(max, (value || 0) + 1))}
        className={`${w} flex items-center justify-center transition-colors hover:bg-[#0001]`}
        style={{ borderLeft: `1px solid ${T.border}` }}>
        <Plus size={11} style={{ color }} />
      </button>
    </div>
  );
};

const PriceInput = ({ valor, onChange, compact = false, dark = false }) => (
  <div className={`inline-flex items-baseline gap-1.5 ${compact ? "px-1.5 py-0.5" : "px-2 py-1"} border-b-2 group`}
    style={{ borderColor: T.gold }}>
    <span className="text-[10px] uppercase tracking-wider" style={{ color: dark ? T.cream : T.inkSoft }}>R$</span>
    <input type="number" step="0.5" value={valor}
      onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
      className={`${compact ? "w-12 text-lg" : "w-16 text-3xl"} outline-none bg-transparent font-serif text-right`}
      style={{ color: dark ? T.paper : T.ink, fontFamily: "'Fraunces', serif" }} />
    <Pencil size={10} style={{ color: T.gold, opacity: 0.6 }}
      className="group-hover:opacity-100 transition-opacity" />
  </div>
);

const CMVBadge = ({ pct, size = "md" }) => {
  const c = classificarCMV(pct);
  const Icon = pct == null ? Eye : pct <= 30 ? ShieldCheck : AlertCircle;
  return (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1"
      style={{ background: c.cor + "20", border: `1px solid ${c.cor}60`, color: c.cor }}>
      <Icon size={size === "md" ? 12 : 14} />
      <span className={size === "md" ? "text-xs" : "text-sm"}
        style={{ fontFamily: "'Fraunces', serif", fontWeight: 600 }}>
        {pct != null ? pct.toFixed(1).replace(".", ",") + "%" : "—"}
      </span>
      <span className="text-[9px] tracking-widest uppercase opacity-80">{c.label}</span>
    </div>
  );
};

const IconBtn = ({ onClick, icon: Icon, color = T.ink, title, danger = false }) => (
  <button onClick={onClick} title={title}
    className="p-1.5 transition-colors hover:bg-[#0001]"
    style={{ border: `1px solid ${danger ? T.brick + "60" : T.border}`, color: danger ? T.brick : color, background: T.paper }}>
    <Icon size={13} />
  </button>
);

const Btn = ({ children, onClick, variant = "default", icon: Icon, size = "md", disabled = false }) => {
  const styles = {
    default: { bg: T.paper, color: T.ink, border: T.border },
    primary: { bg: T.ink, color: T.paper, border: T.ink },
    accent: { bg: T.brick, color: T.paper, border: T.brick },
    ghost: { bg: "transparent", color: T.inkSoft, border: T.border },
    danger: { bg: T.paper, color: T.brick, border: T.brick + "60" },
  };
  const s = styles[variant];
  const padding = size === "sm" ? "px-2.5 py-1.5" : "px-3.5 py-2";
  const textSize = size === "sm" ? "text-[10px]" : "text-[11px]";
  return (
    <button onClick={onClick} disabled={disabled}
      className={`inline-flex items-center gap-2 ${padding} ${textSize} tracking-widest uppercase transition-all`}
      style={{
        background: s.bg, color: s.color, border: `1px solid ${s.border}`,
        opacity: disabled ? 0.4 : 1, cursor: disabled ? "not-allowed" : "pointer",
      }}>
      {Icon && <Icon size={size === "sm" ? 11 : 12} />}
      {children}
    </button>
  );
};

const Modal = ({ open, onClose, title, kicker, children, width = "max-w-2xl", actions }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 no-print"
      style={{ background: "#1F1B17CC" }}>
      <div className={`w-full ${width} max-h-[90vh] flex flex-col`}
        style={{ background: T.paper, border: `1px solid ${T.ink}` }}>
        <div className="px-6 py-5 flex items-start justify-between gap-4"
          style={{ borderBottom: `1px solid ${T.border}` }}>
          <div>
            {kicker && (
              <div className="text-[10px] tracking-[0.3em] uppercase mb-1" style={{ color: T.brick }}>{kicker}</div>
            )}
            <h2 className="font-serif text-3xl leading-none"
              style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>{title}</h2>
          </div>
          <button onClick={onClose} className="p-1.5 transition-colors hover:bg-[#0001]"
            style={{ border: `1px solid ${T.border}` }}>
            <X size={14} style={{ color: T.ink }} />
          </button>
        </div>
        <div className="flex-1 overflow-auto p-6">{children}</div>
        {actions && (
          <div className="px-6 py-4 flex items-center justify-end gap-2"
            style={{ borderTop: `1px solid ${T.border}`, background: T.paperDark }}>
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};

const InsumoAutocomplete = ({ insumos, onSelect, onCriar, jaUsados = [], placeholder = "Buscar ou criar..." }) => {
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState(false);
  const ref = useRef();
  const sugestoes = useMemo(() => {
    const q = busca.toLowerCase().trim();
    if (!q) return insumos.filter((i) => !jaUsados.includes(i.id)).slice(0, 12);
    return insumos.filter((i) =>
      !jaUsados.includes(i.id) &&
      (i.nome.toLowerCase().includes(q) || i.categoria.toLowerCase().includes(q))
    ).slice(0, 12);
  }, [busca, insumos, jaUsados]);
  const matchExato = insumos.find((i) => i.nome.toLowerCase() === busca.toLowerCase().trim());
  const podeCriar = busca.trim().length > 1 && !matchExato;
  useEffect(() => {
    const fora = (e) => { if (ref.current && !ref.current.contains(e.target)) setAberto(false); };
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, []);
  return (
    <div ref={ref} className="relative">
      <div className="flex items-center gap-2 px-3 py-2 border" style={{ borderColor: T.border, background: T.paper }}>
        <Search size={13} style={{ color: T.inkSoft }} />
        <input value={busca} onChange={(e) => { setBusca(e.target.value); setAberto(true); }}
          onFocus={() => setAberto(true)} placeholder={placeholder}
          className="flex-1 text-sm outline-none bg-transparent" style={{ color: T.ink }} />
      </div>
      {aberto && (sugestoes.length > 0 || podeCriar) && (
        <div className="absolute z-10 left-0 right-0 mt-1 border max-h-72 overflow-auto"
          style={{ background: T.paper, borderColor: T.ink, boxShadow: "0 8px 0 -4px #0002" }}>
          {sugestoes.map((i) => (
            <button key={i.id} onClick={() => { onSelect(i.id); setBusca(""); setAberto(false); }}
              className="w-full text-left px-3 py-2 flex items-center justify-between hover:bg-[#0001] transition-colors"
              style={{ borderBottom: `1px solid ${T.border}40` }}>
              <div>
                <div className="text-sm" style={{ color: T.ink }}>{i.nome}</div>
                <div className="text-[10px]" style={{ color: T.inkSoft }}>{i.categoria} · {i.unidadeBase}</div>
              </div>
              {i.isReceita && <Pill color={T.gold}>Receita</Pill>}
            </button>
          ))}
          {podeCriar && (
            <button onClick={() => { onCriar(busca.trim()); setBusca(""); setAberto(false); }}
              className="w-full text-left px-3 py-2.5 flex items-center gap-2 transition-colors"
              style={{ background: T.paperWarm, color: T.brick }}>
              <PlusCircle size={13} />
              <span className="text-sm">
                Criar novo insumo: <strong style={{ fontFamily: "'Fraunces', serif" }}>"{busca}"</strong>
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

const TextField = ({ label, value, onChange, type = "text", step }) => (
  <label className="block">
    {label && (<div className="text-[10px] tracking-widest uppercase mb-1.5" style={{ color: T.inkSoft }}>{label}</div>)}
    <input type={type} value={value} onChange={(e) =>
      onChange(type === "number" ? (parseFloat(e.target.value) || 0) : e.target.value)
    } step={step}
      className="w-full px-3 py-2 text-sm outline-none border"
      style={{ borderColor: T.border, background: T.paper, color: T.ink, fontFamily: "'Fraunces', serif" }} />
  </label>
);

/* ============================================================================
   1. DASHBOARD
============================================================================ */

function Dashboard({ pizzas, insumos, selecao, precos, vendas, historicoListas, estoque }) {
  const [filtroMix, setFiltroMix] = useState("30");
  const cmvMedio = useMemo(() => {
    if (pizzas.length === 0) return null;
    let cmvTotal = 0, fatTotal = 0;
    pizzas.forEach((p) => {
      cmvTotal += custoPizza(p, insumos, selecao, precos);
      fatTotal += p.precoVenda;
    });
    return fatTotal > 0 ? (cmvTotal / fatTotal) * 100 : null;
  }, [pizzas, insumos, selecao, precos]);

  const faturamentoVendas = vendas.reduce((a, v) => a + (v.total || 0), 0);
  const ultimaLista = historicoListas[historicoListas.length - 1];

  const insumosCotaveis = insumos.filter((i) => !i.isReceita);
  const insumosEstocados = insumosCotaveis.filter((i) => (estoque[i.id] || 0) > 0).length;
  const valorEstoque = useMemo(() => {
    let total = 0;
    Object.entries(estoque).forEach(([id, qtd]) => {
      const preco = precoDoInsumo(id, selecao, precos);
      if (preco != null) total += qtd * preco;
    });
    return total;
  }, [estoque, selecao, precos]);

  const mixUltimas = useMemo(() => {
    let vendasFiltradas = vendas;
    if (filtroMix !== "all") {
       const limite = new Date();
       limite.setDate(limite.getDate() - parseInt(filtroMix));
       vendasFiltradas = vendasFiltradas.filter(v => new Date(v.data) >= limite);
    }

    const counts = {};
    vendasFiltradas.forEach((v) =>
      Object.entries(v.pizzas || {}).forEach(([id, q]) => {
        counts[id] = (counts[id] || 0) + q;
      })
    );
    return pizzas.map((p) => ({ nome: p.nome, qtd: counts[p.id] || 0, cor: p.cor }))
      .filter((p) => p.qtd > 0).sort((a, b) => b.qtd - a.qtd);
  }, [vendas, pizzas, filtroMix]);

  const faltantes = useMemo(() => {
    const missing = [];
    insumos.filter(i => i.cat === "Bebidas" || i.categoria === "Bebidas").forEach(b => {
      if ((estoque[b.id] || 0) <= 0 && b.ativoNoCardapio !== false) missing.push({ id: b.id, nome: b.nome, tipo: 'Bebida' });
    });
    const usedInsumoIds = new Set();
    pizzas.forEach(p => {
      if (p.ativoNoCardapio !== false) {
        p.ingredientes.forEach(ing => {
          usedInsumoIds.add(ing.insumoId || ing.id);
        });
      }
    });
    Array.from(usedInsumoIds).forEach(id => {
      const ins = insumos.find(i => i.id === id);
      if (ins && (estoque[id] || 0) <= 0) {
         missing.push({ id: id, nome: ins.nome, tipo: 'Ingrediente' });
      }
    });
    return missing;
  }, [insumos, pizzas, estoque]);

  return (
    <>
      <SectionTitle kicker="Painel Geral" title="Bella Casa"
        subtitle="Visão consolidada — pizzas, estoque, compras e vendas" />

      <div className="grid grid-cols-4 gap-4 mb-8">
        <Stat label="Sabores cadastrados" value={pizzas.length} sub="receitas de pizza" accent={T.brick} />
        <div className="relative p-6 border h-full" style={{ borderColor: T.border, background: T.paper }}>
          <div className="absolute top-0 left-0 w-8 h-px" style={{ background: T.gold }} />
          <div className="text-[10px] tracking-[0.25em] uppercase mb-3" style={{ color: T.inkSoft }}>CMV médio</div>
          {cmvMedio != null ? (
            <>
              <div className="font-serif text-3xl leading-none"
                style={{ color: classificarCMV(cmvMedio).cor, fontFamily: "'Fraunces', serif" }}>
                {fmtN(cmvMedio, 1)}%
              </div>
              <div className="mt-2"><CMVBadge pct={cmvMedio} /></div>
            </>
          ) : (
            <div className="text-sm italic" style={{ color: T.inkSoft }}>Sem cotações</div>
          )}
        </div>
        <Stat label="Vendas registradas" value={vendas.length}
          sub={fmtBRL(faturamentoVendas) + " faturado"} accent={T.olive} trend="up" />
        <Stat label="Valor em estoque" value={fmtBRL(valorEstoque)}
          sub={`${insumosEstocados} insumos`} accent={T.oliveDark} />
      </div>

      <div className="grid grid-cols-4 gap-4 mb-8">
        <Card className="col-span-2 p-6">
          <div className="flex justify-between items-end mb-4">
            <div>
               <div className="text-[10px] tracking-[0.25em] uppercase mb-1" style={{ color: T.inkSoft }}>Mix de vendas</div>
               <h3 className="font-serif text-2xl" style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>
                 Pizzas mais pedidas
               </h3>
            </div>
            <select className="px-2 py-1 text-xs border bg-transparent" style={{ borderColor: T.border, color: T.ink }}
                    value={filtroMix} onChange={e => setFiltroMix(e.target.value)}>
               <option value="7">Últimos 7 dias</option>
               <option value="30">Últimos 30 dias</option>
               <option value="90">Últimos 90 dias</option>
               <option value="all">Todo o período</option>
            </select>
          </div>
          {mixUltimas.length > 0 ? (
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height={220} minWidth={1} minHeight={1}>
                <BarChart data={mixUltimas} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid stroke={T.border} strokeDasharray="2 4" vertical={false} />
                  <XAxis dataKey="nome" tick={{ fill: T.inkSoft, fontSize: 10 }} axisLine={{ stroke: T.border }} tickLine={false} />
                  <YAxis tick={{ fill: T.inkSoft, fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: T.paper, border: `1px solid ${T.border}`, fontSize: 11 }} />
                  <Bar dataKey="qtd" radius={[2, 2, 0, 0]}>
                    {mixUltimas.map((p, i) => <Cell key={i} fill={p.cor} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="py-12 text-center text-sm italic" style={{ color: T.inkSoft }}>
              Nenhuma venda registrada. Vá em <strong>Vendas</strong> para registrar a primeira.
            </div>
          )}
        </Card>

        <Card className="p-6" style={{ background: T.oliveDark, color: T.paper }}>
          <div className="text-[10px] tracking-[0.3em] uppercase mb-2" style={{ color: T.cream }}>
            Última lista de compras
          </div>
          {ultimaLista ? (
            <>
              <h3 className="font-serif text-4xl mb-1" style={{ fontFamily: "'Fraunces', serif", color: T.gold }}>
                {fmtBRL(ultimaLista.custoTotal)}
              </h3>
              <p className="text-xs italic" style={{ color: T.cream }}>
                {ultimaLista.nome} · {dataLegivel(ultimaLista.data)}
              </p>
              <div className="mt-6 pt-4 space-y-2 text-xs"
                style={{ borderTop: `1px solid ${T.gold}40`, color: T.cream }}>
                <div className="flex justify-between">
                  <span>Pizzas previstas</span>
                  <span style={{ color: T.paper, fontFamily: "'Fraunces', serif" }}>
                    {Object.values(ultimaLista.quantitativos?.pizzas || {}).reduce((a, b) => a + (b || 0), 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Total no histórico</span>
                  <span style={{ color: T.paper, fontFamily: "'Fraunces', serif" }}>
                    {historicoListas.length} listas
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="text-sm italic mt-4" style={{ color: T.cream }}>
              Vá em <strong style={{ color: T.gold }}>Compras</strong> para criar a primeira lista.
            </div>
          )}
        </Card>

        <Card className="p-6 flex flex-col h-full">
          <div className="text-[10px] tracking-[0.25em] uppercase mb-1 flex items-center gap-2" style={{ color: T.brick }}>
            <AlertCircle size={14} /> Alertas de Estoque
          </div>
          <h3 className="font-serif text-xl mb-4" style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>
            Itens Zerados
          </h3>
          <div className="flex-1 overflow-y-auto pr-2 space-y-2 max-h-[160px]">
            {faltantes.length === 0 ? (
               <div className="text-sm italic" style={{ color: T.inkSoft }}>Nenhum alerta. Estoque ok!</div>
            ) : (
               faltantes.map((f, i) => (
                 <div key={i} className="flex flex-col p-2 rounded border" style={{ borderColor: T.brick + "40", background: T.brick + "05" }}>
                   <span className="font-bold text-sm" style={{ color: T.ink }}>{f.nome}</span>
                   <span className="text-[10px] uppercase tracking-wider" style={{ color: T.brick }}>{f.tipo}</span>
                 </div>
               ))
            )}
          </div>
        </Card>
      </div>
    </>
  );
}

/* ============================================================================
   2. RECEITAS — editar pizzas + receitas-mãe
============================================================================ */

function Receitas({ pizzas, setPizzas, insumos, setInsumos, selecao, precos, setPrecos }) {
  const [tab, setTab] = useState("pizzas");
  const [editando, setEditando] = useState(null);
  const [tipo, setTipo] = useState("pizza");

  const abrirNovaPizza = () => {
    const cor = PALETA_PIZZA[pizzas.length % PALETA_PIZZA.length];
    setEditando({ id: uid("p"), nome: "", cor, precoVenda: 40, ingredientes: [], _novo: true });
    setTipo("pizza");
  };
  const duplicarPizza = (p) => {
    setEditando({ ...p, id: uid("p"), nome: `${p.nome} (cópia)`,
      ingredientes: p.ingredientes.map((i) => ({ ...i })), _novo: true });
    setTipo("pizza");
  };
  const editarPizza = (p) => {
    setEditando({ ...p, ingredientes: p.ingredientes.map((i) => ({ ...i })) });
    setTipo("pizza");
  };
  const excluirPizza = (p) => {
    sysConfirm(`Excluir a pizza "${p.nome}"?`, () => setPizzas(pizzas.filter((x) => x.id !== p.id)));
  };
  const salvarPizza = (p) => {
    if (!p.nome.trim()) return sysAlert("Dê um nome para a pizza.");
    if (p.ingredientes.length === 0) return sysAlert("Adicione ao menos um ingrediente.");
    if (p._novo) {
      const { _novo, ...rest } = p;
      setPizzas([...pizzas, rest]);
    } else {
      setPizzas(pizzas.map((x) => (x.id === p.id ? p : x)));
    }
    setEditando(null);
  };
  const editarReceita = (r) => {
    setEditando({ ...r, receita: { ...r.receita, ingredientes: r.receita.ingredientes.map((i) => ({ ...i })) } });
    setTipo("receita");
  };
  const salvarReceita = (r) => {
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
  };
  const criarInsumoRapido = (nome) => {
    const novo = {
      id: uid("i"), nome, categoria: "Base (massa e estrutura)",
      unidadeBase: "kg", isReceita: false, receita: null,
    };
    setInsumos([...insumos, novo]);
    setPrecos({ ...precos, [novo.id]: {} });
    return novo;
  };

  const receitasMae = insumos.filter((i) => i.isReceita);

  return (
    <>
      <SectionTitle kicker="Cadastro · Receitas" title="Il Ricettario"
        subtitle="Edite pizzas, ingredientes e receitas-mãe"
        action={tab === "pizzas" && (<Btn onClick={abrirNovaPizza} variant="primary" icon={Plus}>Nova pizza</Btn>)} />

      <div className="flex gap-1 mb-6">
        {[{ id: "pizzas", label: "Sabores de pizza", count: pizzas.length },
          { id: "receitas-mae", label: "Receitas-mãe", count: receitasMae.length }].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className="px-4 py-2 text-[10px] tracking-widest uppercase transition-colors"
            style={{
              background: tab === t.id ? T.ink : "transparent",
              color: tab === t.id ? T.paper : T.ink,
              border: `1px solid ${tab === t.id ? T.ink : T.border}`,
              fontFamily: tab === t.id ? "'Fraunces', serif" : "inherit",
              fontStyle: tab === t.id ? "italic" : "normal",
            }}>
            {t.label} · {t.count}
          </button>
        ))}
      </div>

      {tab === "pizzas" && (
        <div className="grid grid-cols-3 gap-4">
          {pizzas.map((p) => {
            const cmv = custoPizza(p, insumos, selecao, precos);
            const pct = p.precoVenda > 0 ? (cmv / p.precoVenda) * 100 : null;
            return (
              <Card key={p.id} className="p-5" style={{ borderColor: p.cor + "40" }}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] tracking-[0.25em] uppercase" style={{ color: p.cor }}>
                    ✦ {p.ingredientes.length} ingredientes
                  </span>
                  <CMVBadge pct={pct} />
                </div>
                <h3 className="font-serif text-2xl mb-2 leading-tight"
                  style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>{p.nome}</h3>
                <div className="flex items-baseline gap-4 mb-4">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Venda</div>
                    <div className="font-serif text-2xl" style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>
                      {fmtBRL(p.precoVenda)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>CMV</div>
                    <div className="font-serif text-2xl"
                      style={{ color: classificarCMV(pct).cor, fontFamily: "'Fraunces', serif" }}>
                      {fmtBRL(cmv)}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
                  <Btn onClick={() => editarPizza(p)} icon={Pencil} size="sm">Editar</Btn>
                  <Btn onClick={() => duplicarPizza(p)} icon={Copy} size="sm" variant="ghost">Duplicar</Btn>
                  <Btn onClick={() => excluirPizza(p)} icon={Trash2} size="sm" variant="danger" />
                </div>
              </Card>
            );
          })}
          <button onClick={abrirNovaPizza}
            className="border-2 border-dashed flex flex-col items-center justify-center py-12 transition-colors hover:bg-[#0001]"
            style={{ borderColor: T.border, color: T.inkSoft }}>
            <PlusCircle size={28} style={{ color: T.brick }} />
            <span className="mt-3 text-sm" style={{ fontFamily: "'Fraunces', serif", fontStyle: "italic" }}>
              Adicionar nova pizza
            </span>
          </button>
        </div>
      )}

      {tab === "receitas-mae" && (
        <div className="grid grid-cols-3 gap-4">
          {receitasMae.map((r) => {
            const custoUn = custoUnitInsumo(r.id, insumos, selecao, precos);
            return (
              <Card key={r.id} className="p-5">
                <div className="text-[10px] tracking-[0.25em] uppercase mb-2" style={{ color: T.gold }}>
                  ✦ Receita-mãe
                </div>
                <h3 className="font-serif text-2xl mb-3"
                  style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>{r.nome}</h3>
                <div className="grid grid-cols-2 gap-2 text-xs mb-4">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Rendimento</div>
                    <div className="font-serif text-base" style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>
                      {fmtN(r.receita.rendimento, 2)} {r.unidadeBase}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Custo/{r.unidadeBase}</div>
                    <div className="font-serif text-base" style={{ color: T.olive, fontFamily: "'Fraunces', serif" }}>
                      {fmtBRL(custoUn)}
                    </div>
                  </div>
                </div>
                <div className="text-[10px]" style={{ color: T.inkSoft }}>
                  {r.receita.ingredientes.length} ingredientes
                </div>
                <div className="flex gap-2 mt-3">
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
      )}

      <EditorReceita open={!!editando} tipo={tipo} item={editando} insumos={insumos}
        onClose={() => setEditando(null)}
        onSalvar={tipo === "pizza" ? salvarPizza : salvarReceita}
        onCriarInsumo={criarInsumoRapido} onChange={setEditando} />
    </>
  );
}

function EditorReceita({ open, tipo, item, insumos, onClose, onSalvar, onCriarInsumo, onChange }) {
  if (!item) return null;
  const ingredientes = tipo === "pizza" ? item.ingredientes : item.receita.ingredientes;
  const jaUsados = ingredientes.map((i) => i.insumoId || i.id);

  const addIngrediente = (insumoId) => {
    const novoIng = tipo === "pizza" ? { insumoId, qtd: 0.05 } : { id: insumoId, qtd: 0.05 };
    if (tipo === "pizza") onChange({ ...item, ingredientes: [...item.ingredientes, novoIng] });
    else onChange({ ...item, receita: { ...item.receita, ingredientes: [...item.receita.ingredientes, novoIng] } });
  };
  const onCriarNovo = (nome) => { const novo = onCriarInsumo(nome); addIngrediente(novo.id); };
  const updateIng = (idx, patch) => {
    const novos = ingredientes.map((ing, i) => i === idx ? { ...ing, ...patch } : ing);
    if (tipo === "pizza") onChange({ ...item, ingredientes: novos });
    else onChange({ ...item, receita: { ...item.receita, ingredientes: novos } });
  };
  const removeIng = (idx) => {
    const novos = ingredientes.filter((_, i) => i !== idx);
    if (tipo === "pizza") onChange({ ...item, ingredientes: novos });
    else onChange({ ...item, receita: { ...item.receita, ingredientes: novos } });
  };

  return (
    <Modal open={open} onClose={onClose}
      kicker={tipo === "pizza" ? (item._novo ? "Nova pizza" : "Editar pizza") : "Editar receita-mãe"}
      title={item.nome || "Sem nome"} width="max-w-3xl"
      actions={<>
        <Btn onClick={onClose} variant="ghost">Cancelar</Btn>
        <Btn onClick={() => onSalvar(item)} variant="primary" icon={Save}>Salvar</Btn>
      </>}
    >
      {tipo === "pizza" ? (
        <div className="grid grid-cols-3 gap-4 mb-6 pb-6" style={{ borderBottom: `1px solid ${T.border}` }}>
          <TextField label="Nome" value={item.nome} onChange={(v) => onChange({ ...item, nome: v })} />
          <TextField label="Preço de venda (R$)" type="number" step="0.5"
            value={item.precoVenda} onChange={(v) => onChange({ ...item, precoVenda: v })} />
          <div>
            <div className="text-[10px] tracking-widest uppercase mb-1.5" style={{ color: T.inkSoft }}>Cor</div>
            <div className="flex gap-1.5 flex-wrap">
              {PALETA_PIZZA.map((c) => (
                <button key={c} onClick={() => onChange({ ...item, cor: c })}
                  className="w-7 h-7 transition-transform"
                  style={{
                    background: c, border: `2px solid ${item.cor === c ? T.ink : "transparent"}`,
                    transform: item.cor === c ? "scale(1.1)" : "scale(1)",
                  }} />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 mb-6 pb-6" style={{ borderBottom: `1px solid ${T.border}` }}>
          <TextField label="Nome" value={item.nome} onChange={(v) => onChange({ ...item, nome: v })} />
          <TextField label={`Rendimento (${item.unidadeBase})`} type="number" step="0.01"
            value={item.receita.rendimento}
            onChange={(v) => onChange({ ...item, receita: { ...item.receita, rendimento: v } })} />
          <TextField label="Tempo de preparo (min)" type="number" step="1"
            value={item.receita.tempoPreparo || ""}
            onChange={(v) => onChange({ ...item, receita: { ...item.receita, tempoPreparo: v } })} />
          <div className="col-span-2">
            <div className="text-[10px] tracking-widest uppercase mb-1.5" style={{ color: T.inkSoft }}>Procedimento</div>
            <textarea value={item.receita.procedimento || ""} onChange={(e) => onChange({ ...item, receita: { ...item.receita, procedimento: e.target.value } })}
              className="w-full px-3 py-2 text-sm outline-none border resize-y min-h-[80px]"
              style={{ borderColor: T.border, background: T.paper, color: T.ink, fontFamily: "'Fraunces', serif" }} />
          </div>
        </div>
      )}

      <div className="mb-3 flex items-baseline justify-between">
        <h4 className="text-[10px] tracking-[0.3em] uppercase" style={{ color: T.brick }}>
          ✦ Ingredientes ({ingredientes.length})
        </h4>
        <span className="text-[10px]" style={{ color: T.inkSoft }}>
          {tipo === "pizza" ? "Quantidade por pizza" : `Por receita (rendimento ${item.receita.rendimento} ${item.unidadeBase})`}
        </span>
      </div>

      <div className="space-y-1.5 mb-4">
        {ingredientes.map((ing, idx) => {
          const insId = ing.insumoId || ing.id;
          const ins = insumos.find((i) => i.id === insId);
          if (!ins) return null;
          return (
            <div key={idx} className="grid grid-cols-12 gap-3 items-center px-3 py-2 border"
              style={{ borderColor: T.border, background: T.paper }}>
              <div className="col-span-5">
                <div className="text-sm" style={{ color: T.ink }}>{ins.nome}</div>
                <div className="text-[10px]" style={{ color: T.inkSoft }}>
                  {ins.categoria}{ins.isReceita && " · Receita"}
                </div>
              </div>
              <div className="col-span-3 flex items-center gap-2">
                <input type="number" step="0.01" value={round2(ing.qtd)}
                  onChange={(e) => updateIng(idx, { qtd: parseFloat(e.target.value) || 0 })}
                  className="w-full px-2 py-1 text-sm outline-none border"
                  style={{ borderColor: T.border, background: T.paper, color: T.ink, fontFamily: "'Fraunces', serif" }} />
                <span className="text-[10px]" style={{ color: T.inkSoft }}>{ins.unidadeBase}</span>
              </div>
              <div className="col-span-3 text-xs text-right" style={{ color: T.inkSoft }}>
                {ins.unidadeBase === "kg" && ing.qtd < 1 && `(${(ing.qtd * 1000).toFixed(0)} g)`}
              </div>
              <div className="col-span-1 flex justify-end">
                <IconBtn onClick={() => removeIng(idx)} icon={Trash2} danger title="Remover" />
              </div>
            </div>
          );
        })}
        {ingredientes.length === 0 && (
          <div className="py-8 text-center text-sm italic"
            style={{ color: T.inkSoft, border: `1px dashed ${T.border}` }}>
            Nenhum ingrediente. Adicione abaixo.
          </div>
        )}
      </div>

      <div>
        <div className="text-[10px] tracking-[0.3em] uppercase mb-2" style={{ color: T.olive }}>
          ✦ Adicionar ingrediente
        </div>
        <InsumoAutocomplete insumos={insumos} jaUsados={jaUsados}
          onSelect={addIngrediente} onCriar={onCriarNovo}
          placeholder="Buscar insumo existente ou digite um novo nome..." />
        <p className="mt-2 text-[10px] italic" style={{ color: T.inkSoft }}>
          Insumos novos são criados sem preço — vá em <strong>Fornecedores</strong> para cotá-los.
        </p>
      </div>
    </Modal>
  );
}

/* ============================================================================
   3. ANÁLISE DE PREÇO — concorrentes editáveis
============================================================================ */

function AnalisePreco({ pizzas, setPizzas, insumos, selecao, precos, concorrentes, setConcorrentes, publicarCardapio }) {
  const [sel, setSel] = useState(pizzas[0]?.id);
  const pz = pizzas.find((p) => p.id === sel) || pizzas[0];

  useEffect(() => {
    if (!pizzas.find((p) => p.id === sel)) setSel(pizzas[0]?.id);
  }, [pizzas, sel]);

  const cmvCardapio = useMemo(() => {
    if (pizzas.length === 0) return 0;
    let cmvTot = 0, fatTot = 0;
    pizzas.forEach((p) => {
      cmvTot += custoPizza(p, insumos, selecao, precos);
      fatTot += p.precoVenda;
    });
    return fatTot > 0 ? cmvTot / fatTot : 0;
  }, [pizzas, insumos, selecao, precos]);

  const ticketCardapio = useMemo(() => {
    return pizzas.length > 0 ? pizzas.reduce((a, p) => a + p.precoVenda, 0) / pizzas.length : 0;
  }, [pizzas]);

  const [cardapioPublico] = usePersistedState("bellacasa:cardapio_publico", null);
  const pizzaPublica = cardapioPublico?.pizzas?.find(p => p.id === pz?.id);
  const precoPublicado = pizzaPublica?.precoVenda;
  const diferePreco = precoPublicado && precoPublicado !== pz.precoVenda;

  if (!pz) {
    return (
      <>
        <SectionTitle kicker="Análise de Preço" title="Posizionamento" />
        <Card className="p-8 text-center text-sm italic" style={{ color: T.inkSoft }}>
          Cadastre uma pizza primeiro em <strong>Receitas</strong>.
        </Card>
      </>
    );
  }

  const cmv = custoPizza(pz, insumos, selecao, precos);
  const pct = pz.precoVenda > 0 ? (cmv / pz.precoVenda) * 100 : null;
  const cls = classificarCMV(pct);
  const concorrentesAtivos = concorrentes[pz.id] || {};
  const valoresCompetencia = [
    { nome: "Bella Casa", preco: pz.precoVenda, destaque: true },
    ...Object.entries(concorrentesAtivos).map(([nome, preco]) => ({ nome, preco, destaque: false })),
  ].sort((a, b) => a.preco - b.preco);
  const mediaConc = Object.values(concorrentesAtivos).reduce((a, b) => a + b, 0) /
                    (Object.keys(concorrentesAtivos).length || 1);
  const deltaMedia = pz.precoVenda - mediaConc;

  const updatePrecoVenda = (v) =>
    setPizzas(pizzas.map((p) => (p.id === pz.id ? { ...p, precoVenda: v } : p)));
  const updateConcorrente = (nome, valor) =>
    setConcorrentes({ ...concorrentes, [pz.id]: { ...(concorrentes[pz.id] || {}), [nome]: valor } });
  const addConcorrente = () => {
    const nome = prompt("Nome do concorrente:");
    if (!nome || !nome.trim()) return;
    updateConcorrente(nome.trim(), 50);
  };
  const removeConcorrente = (nome) => {
    sysConfirm(`Remover ${nome}?`, () => {
      const novos = { ...concorrentes[pz.id] };
      delete novos[nome];
      setConcorrentes({ ...concorrentes, [pz.id]: novos });
    });
  };

  return (
    <>
      <div className="flex items-start justify-between mb-2">
        <SectionTitle kicker="Análise de Preço · Concorrência Local" title="Posizionamento"
          subtitle="Simule preços e compare. O cliente só vê as alterações após Publicar." />
        <button onClick={publicarCardapio} className="px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white font-bold rounded-lg text-xs shadow flex items-center gap-2 transition-colors uppercase tracking-widest mt-6">
          <UploadCloud size={16} /> Publicar Preços
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <Stat label="CMV Médio (Cardápio)" value={`${fmtN(cmvCardapio * 100, 1)}%`} sub="Média aritmética de todas as pizzas cadastradas" accent={classificarCMV(cmvCardapio * 100).cor} />
        <Stat label="Ticket Médio (Teórico)" value={fmtBRL(ticketCardapio)} sub="Preço médio de 1 pizza (não considera volume real de vendas ou bebidas)" accent={T.gold} />
      </div>

      <Card className="p-4 mb-6 flex items-center gap-6 flex-wrap">
        <div className="text-[10px] tracking-[0.3em] uppercase" style={{ color: T.brick }}>Saúde do CMV</div>
        <div className="flex items-center gap-1.5"><ShieldCheck size={14} style={{ color: T.olive }} />
          <span className="text-xs">≤ 30% <span style={{ color: T.olive, fontWeight: 600 }}>Saudável</span></span></div>
        <div className="flex items-center gap-1.5"><AlertCircle size={14} style={{ color: T.gold }} />
          <span className="text-xs">31–35% <span style={{ color: T.gold, fontWeight: 600 }}>Atenção</span></span></div>
        <div className="flex items-center gap-1.5"><AlertCircle size={14} style={{ color: T.brick }} />
          <span className="text-xs">&gt; 35% <span style={{ color: T.brick, fontWeight: 600 }}>Crítico</span></span></div>
      </Card>

      <div className="grid grid-cols-6 gap-3 mb-8">
        {pizzas.map((p) => {
          const c = custoPizza(p, insumos, selecao, precos);
          const pp = p.precoVenda > 0 ? (c / p.precoVenda) * 100 : null;
          const cc = classificarCMV(pp);
          return (
            <button key={p.id} onClick={() => setSel(p.id)}
              className="text-left p-4 border transition-all"
              style={{
                borderColor: sel === p.id ? T.ink : T.border,
                background: sel === p.id ? T.paperWarm : T.paper,
              }}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px]" style={{ color: p.cor }}>✦</span>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px]"
                  style={{ background: cc.cor + "20", color: cc.cor, fontFamily: "'Fraunces', serif" }}>
                  <span className="w-1 h-1 rounded-full" style={{ background: cc.cor }} />
                  {pp != null ? pp.toFixed(0) + "%" : "—"}
                </span>
              </div>
              <div className="text-xs leading-tight mb-2" style={{ color: T.ink }}>{p.nome}</div>
              <div className="font-serif text-lg" style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>
                {fmtBRL(p.precoVenda)}
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-5 gap-4">
        <Card className="col-span-2 p-6" style={{ background: T.ink, color: T.paper, borderColor: cls.cor }}>
          <div className="flex items-center justify-between mb-4">
            <div className="text-[10px] tracking-[0.3em] uppercase" style={{ color: T.gold }}>Simulador · {pz.nome}</div>
            <CMVBadge pct={pct} size="lg" />
          </div>
          <div className="mb-4">
            <div className="text-[10px] uppercase tracking-wider mb-2" style={{ color: T.cream }}>Preço de venda</div>
            <PriceInput valor={pz.precoVenda} onChange={updatePrecoVenda} dark />
            {diferePreco && (
              <div className="mt-3 text-xs flex items-center gap-2" style={{ color: T.cream }}>
                <span className="opacity-70 flex items-center gap-1">
                  <History size={12} />
                  Último preço publicado: <strong>{fmtBRL(precoPublicado)}</strong>
                </span>
                <button 
                  onClick={() => updatePrecoVenda(precoPublicado)}
                  className="px-2 py-0.5 rounded text-[10px] uppercase tracking-wider transition-colors hover:bg-white/10"
                  style={{ border: `1px solid ${T.gold}50`, color: T.gold }}
                >
                  Resetar
                </button>
              </div>
            )}
            <input type="range" min={Math.max(cmv * 1.3, 1)} max={Math.max(cmv * 5, 100)} step="0.05"
              value={pz.precoVenda} onChange={(e) => updatePrecoVenda(parseFloat(e.target.value))}
              className="w-full mt-4" style={{ accentColor: cls.cor }} />
            <div className="flex justify-between text-[10px] mt-1" style={{ color: T.cream }}>
              <span>{fmtBRL(cmv * 1.3)}</span><span>{fmtBRL(cmv * 5)}</span>
            </div>
          </div>
          <div className="pt-4 space-y-2" style={{ borderTop: `1px solid ${T.gold}40` }}>
            <div className="flex justify-between text-xs" style={{ color: T.cream }}>
              <span>CMV (custo)</span>
              <span style={{ color: T.paper, fontFamily: "'Fraunces', serif" }}>{fmtBRL(cmv)}</span>
            </div>
            <div className="flex justify-between text-xs" style={{ color: T.cream }}>
              <span>CMV%</span>
              <span style={{ color: cls.cor, fontFamily: "'Fraunces', serif", fontWeight: 600 }}>{fmtN(pct, 2)}%</span>
            </div>
            <div className="flex justify-between text-base pt-2" style={{ borderTop: `1px dashed ${T.gold}30` }}>
              <span>Lucro bruto</span>
              <span className="font-serif text-xl"
                style={{ fontFamily: "'Fraunces', serif", color: pz.precoVenda - cmv > 0 ? T.gold : T.brick }}>
                {fmtBRL(pz.precoVenda - cmv)}
              </span>
            </div>
            {pct > 30 && (
              <div className="mt-4 pt-3 text-[11px] italic"
                style={{ borderTop: `1px solid ${T.gold}40`, color: T.cream }}>
                Para CMV ≤ 30%, preço mínimo: <strong style={{ color: T.gold }}>{fmtBRL(cmv / 0.3)}</strong>
              </div>
            )}
          </div>
        </Card>

        <Card className="col-span-3 p-6">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <div className="text-[10px] tracking-[0.3em] uppercase mb-1" style={{ color: T.brick }}>
                Concorrência local
              </div>
              <h3 className="font-serif text-2xl" style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>
                Preços editáveis
              </h3>
            </div>
            <Btn onClick={addConcorrente} icon={Plus} size="sm">Adicionar</Btn>
          </div>

          <div className="space-y-2 mb-4">
            {valoresCompetencia.map((c) => {
              const max = Math.max(...valoresCompetencia.map((x) => x.preco));
              return (
                <div key={c.nome} className="grid grid-cols-12 gap-3 items-center">
                  <div className="col-span-3 text-xs"
                    style={{ color: c.destaque ? T.brick : T.ink, fontWeight: c.destaque ? 600 : 400 }}>
                    {c.destaque ? "▸ " : ""}{c.nome}
                  </div>
                  <div className="col-span-6">
                    <div className="h-2 relative" style={{ background: T.paperDark }}>
                      <div className="h-full" style={{
                        width: `${(c.preco / max) * 100}%`,
                        background: c.destaque ? T.brick : T.smoke,
                      }} />
                    </div>
                  </div>
                  <div className="col-span-2">
                    {c.destaque ? (
                      <div className="text-sm text-right"
                        style={{ color: T.brick, fontFamily: "'Fraunces', serif", fontWeight: 600 }}>
                        {fmtBRL(c.preco)}
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <span className="text-[10px]" style={{ color: T.inkSoft }}>R$</span>
                        <input type="number" step="0.5" value={c.preco}
                          onChange={(e) => updateConcorrente(c.nome, parseFloat(e.target.value) || 0)}
                          className="w-16 px-1.5 py-1 text-sm outline-none border text-right"
                          style={{ borderColor: T.border, background: T.paper, color: T.ink, fontFamily: "'Fraunces', serif" }} />
                      </div>
                    )}
                  </div>
                  <div className="col-span-1 flex justify-end">
                    {!c.destaque && (
                      <IconBtn onClick={() => removeConcorrente(c.nome)} icon={X} danger title="Remover" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4" style={{ borderTop: `1px solid ${T.border}` }}>
            <div>
              <div className="text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Média concorrência</div>
              <div className="font-serif text-xl" style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>
                {fmtBRL(mediaConc)}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Sua diferença</div>
              <div className="font-serif text-xl"
                style={{ color: deltaMedia < 0 ? T.olive : T.brick, fontFamily: "'Fraunces', serif" }}>
                {deltaMedia >= 0 ? "+" : ""}{fmtBRL(deltaMedia)}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Posicionamento</div>
              <div className="font-serif text-xl italic" style={{ color: T.gold, fontFamily: "'Fraunces', serif" }}>
                {deltaMedia < -5 ? "Abaixo" : deltaMedia > 5 ? "Acima" : "Próximo"}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}

/* ============================================================================
   4. FORNECEDORES — matriz de preços editável
============================================================================ */

function Fornecedores({ insumos, fornecedores, setFornecedores, precos, setPrecos, selecao, setSelecao }) {
  const [busca, setBusca] = useState("");
  const [catFiltro, setCatFiltro] = useState("");
  const [destacar, setDestacar] = useState(false);

  const insumosCotaveis = insumos.filter((i) => !i.isReceita);

  const filtrados = useMemo(() => {
    const q = busca.toLowerCase().trim();
    return insumosCotaveis.filter((i) => {
      if (catFiltro && i.categoria !== catFiltro) return false;
      if (!q) return true;
      if (i.nome.toLowerCase().includes(q)) return true;
      const cot = precos[i.id] || {};
      return fornecedores.some((f) => f.nome.toLowerCase().includes(q) && cot[f.id] != null);
    });
  }, [insumosCotaveis, busca, catFiltro, precos, fornecedores]);

  const grupos = useMemo(() => {
    const g = {};
    filtrados.forEach((i) => { if (!g[i.categoria]) g[i.categoria] = []; g[i.categoria].push(i); });
    return g;
  }, [filtrados]);

  const updatePreco = (insumoId, forId, valor) => {
    const novo = { ...precos };
    if (!novo[insumoId]) novo[insumoId] = {};
    else novo[insumoId] = { ...novo[insumoId] };
    if (valor === "" || valor == null || isNaN(valor)) delete novo[insumoId][forId];
    else novo[insumoId][forId] = valor;
    setPrecos(novo);
  };

  const setSel = (insumoId, forId) => setSelecao({ ...selecao, [insumoId]: forId });

  const addFornecedor = () => {
    const nome = prompt("Nome do novo fornecedor:");
    if (!nome || !nome.trim()) return;
    setFornecedores([...fornecedores, { id: uid("f"), nome: nome.trim() }]);
  };
  const removeFornecedor = (f) => {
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
  };
  const renomearFornecedor = (f) => {
    const nome = prompt("Novo nome:", f.nome);
    if (!nome || !nome.trim()) return;
    setFornecedores(fornecedores.map((x) => (x.id === f.id ? { ...x, nome: nome.trim() } : x)));
  };
  const escolherMaisBarato = () => {
    const nova = { ...selecao };
    insumosCotaveis.forEach((i) => {
      const mb = menorPreco(i.id, precos);
      if (mb) nova[i.id] = mb.fornecedorId;
    });
    setSelecao(nova);
  };

  return (
    <>
      <SectionTitle kicker={`Cotações · ${fornecedores.length} fornecedores`}
        title="Listino Fornitori"
        subtitle="Matriz de preços por fornecedor — escolha quem fornece cada item"
        action={
          <div className="flex gap-2">
            <Btn onClick={escolherMaisBarato} icon={Star} variant="ghost" size="sm">
              Selecionar mais barato
            </Btn>
            <Btn onClick={addFornecedor} icon={Plus} variant="primary">Novo fornecedor</Btn>
          </div>
        }
      />

      <Card className="p-4 mb-4 flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 px-3 py-2 border flex-1 min-w-64"
          style={{ borderColor: T.border, background: T.paper }}>
          <Search size={13} style={{ color: T.inkSoft }} />
          <input value={busca} onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar insumo ou fornecedor..."
            className="flex-1 text-sm outline-none bg-transparent" style={{ color: T.ink }} />
        </div>
        <select value={catFiltro} onChange={(e) => setCatFiltro(e.target.value)}
          className="px-3 py-2 text-sm outline-none border"
          style={{ borderColor: T.border, background: T.paper, color: T.ink }}>
          <option value="">Todas categorias</option>
          {CATEGORIAS.filter((c) => c !== "Receitas-mãe").map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <label className="inline-flex items-center gap-2 px-3 py-2 cursor-pointer"
          style={{ border: `1px solid ${destacar ? T.olive : T.border}`,
                   background: destacar ? T.olive + "10" : T.paper }}>
          <input type="checkbox" checked={destacar} onChange={(e) => setDestacar(e.target.checked)}
            style={{ accentColor: T.olive }} />
          <Star size={12} style={{ color: destacar ? T.olive : T.inkSoft }} />
          <span className="text-[10px] tracking-widest uppercase"
            style={{ color: destacar ? T.olive : T.inkSoft }}>
            Destacar mais barato
          </span>
        </label>
      </Card>

      <Card className="overflow-auto" style={{ maxHeight: "70vh" }}>
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-20" style={{ background: T.paperDark }}>
            <tr>
              <th className="sticky left-0 z-30 text-left px-3 py-3 text-[10px] uppercase tracking-wider"
                style={{ color: T.inkSoft, background: T.paperDark, borderBottom: `1px solid ${T.border}` }}>
                Insumo
              </th>
              {fornecedores.map((f) => (
                <th key={f.id} className="px-3 py-3 text-[10px] uppercase tracking-wider min-w-[140px]"
                  style={{ color: T.inkSoft, borderBottom: `1px solid ${T.border}`, borderLeft: `1px solid ${T.border}` }}>
                  <div className="flex items-center justify-between gap-2">
                    <span style={{ color: T.ink, fontFamily: "'Fraunces', serif", fontStyle: "italic" }}>{f.nome}</span>
                    <div className="flex gap-1 opacity-60">
                      <button onClick={() => renomearFornecedor(f)} title="Renomear">
                        <Pencil size={10} style={{ color: T.inkSoft }} />
                      </button>
                      <button onClick={() => removeFornecedor(f)} title="Remover">
                        <X size={10} style={{ color: T.brick }} />
                      </button>
                    </div>
                  </div>
                </th>
              ))}
              <th className="px-3 py-3 text-[10px] uppercase tracking-wider min-w-[180px]"
                style={{ color: T.brick, borderBottom: `1px solid ${T.border}`, borderLeft: `1px solid ${T.border}` }}>
                Selecionado
              </th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(grupos).map(([cat, itens]) => (
              <React.Fragment key={cat}>
                <tr>
                  <td colSpan={fornecedores.length + 2}
                    className="px-3 py-2 text-[10px] tracking-[0.25em] uppercase"
                    style={{ color: T.brick, background: T.paperWarm, borderBottom: `1px solid ${T.border}` }}>
                    ✦ {cat} — {itens.length} itens
                  </td>
                </tr>
                {itens.map((ins) => {
                  const mb = destacar ? menorPreco(ins.id, precos) : null;
                  return (
                    <tr key={ins.id} style={{ borderBottom: `1px solid ${T.border}40` }}>
                      <td className="sticky left-0 z-10 px-3 py-2"
                        style={{ background: T.paper, borderRight: `1px solid ${T.border}` }}>
                        <div className="text-sm" style={{ color: T.ink }}>{ins.nome}</div>
                        <div className="text-[10px]" style={{ color: T.inkSoft }}>R$/{ins.unidadeBase}</div>
                      </td>
                      {fornecedores.map((f) => {
                        const v = precos[ins.id]?.[f.id];
                        const ehMaisBarato = mb && mb.fornecedorId === f.id;
                        return (
                          <td key={f.id} className="px-2 py-1.5"
                            style={{ borderLeft: `1px solid ${T.border}40`,
                              background: ehMaisBarato ? T.olive + "20" : "transparent" }}>
                            <input type="number" step="0.01" value={v ?? ""}
                              onChange={(e) => {
                                const val = e.target.value === "" ? null : parseFloat(e.target.value);
                                updatePreco(ins.id, f.id, val);
                              }}
                              placeholder="—"
                              className="w-full px-2 py-1 text-sm outline-none border text-right"
                              style={{
                                borderColor: ehMaisBarato ? T.olive : T.border, background: T.paper,
                                color: ehMaisBarato ? T.olive : T.ink, fontFamily: "'Fraunces', serif",
                                fontWeight: ehMaisBarato ? 600 : 400,
                              }} />
                          </td>
                        );
                      })}
                      <td className="px-3 py-2" style={{ borderLeft: `1px solid ${T.border}` }}>
                        <select value={selecao[ins.id] || ""}
                          onChange={(e) => setSel(ins.id, e.target.value)}
                          className="w-full px-2 py-1 text-xs outline-none border"
                          style={{ borderColor: T.brick + "40", background: T.brick + "08", color: T.ink }}>
                          <option value="">Nenhum</option>
                          {fornecedores.map((f) => {
                            const v = precos[ins.id]?.[f.id];
                            if (v == null) return null;
                            return <option key={f.id} value={f.id}>{f.nome} · {fmtBRL(v)}</option>;
                          })}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </React.Fragment>
            ))}
            {filtrados.length === 0 && (
              <tr>
                <td colSpan={fornecedores.length + 2} className="py-12 text-center text-sm italic"
                  style={{ color: T.inkSoft }}>
                  Nenhum insumo encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </>
  );
}

/* ============================================================================
   5. INSUMOS — tabela com preço escolhido por fornecedor
============================================================================ */

function Insumos({ insumos, setInsumos, fornecedores, precos, selecao, irPara }) {
  const [busca, setBusca] = useState("");
  const [catFiltro, setCatFiltro] = useState("");

  const insumosCotaveis = insumos.filter((i) => !i.isReceita);
  const filtrados = useMemo(() => {
    const q = busca.toLowerCase().trim();
    return insumosCotaveis.filter((i) => {
      if (catFiltro && i.categoria !== catFiltro) return false;
      return !q || i.nome.toLowerCase().includes(q);
    });
  }, [insumosCotaveis, busca, catFiltro]);
  const grupos = useMemo(() => {
    const g = {};
    filtrados.forEach((i) => { if (!g[i.categoria]) g[i.categoria] = []; g[i.categoria].push(i); });
    return g;
  }, [filtrados]);

  const semPreco = insumosCotaveis.filter((i) => precoDoInsumo(i.id, selecao, precos) == null);

  const excluirInsumo = (ins) => {
    sysConfirm(`Excluir o insumo "${ins.nome}"?`, () => {
      setInsumos(insumos.filter((x) => x.id !== ins.id));
    });
  };

  return (
    <>
      <SectionTitle kicker={`Cadastro · ${insumosCotaveis.length} insumos`}
        title="Dispensa"
        subtitle="Lista de insumos com fornecedor e preço escolhido"
        action={<Btn onClick={() => irPara("fornecedores")} icon={Store} variant="ghost">Cotar em Fornecedores</Btn>}
      />

      {semPreco.length > 0 && (
        <Card className="p-4 mb-4 flex items-center gap-3"
          style={{ background: T.gold + "15", borderColor: T.gold }}>
          <AlertCircle size={16} style={{ color: T.gold }} />
          <div className="flex-1 text-xs" style={{ color: T.ink }}>
            <strong>{semPreco.length} insumo(s) sem cotação:</strong>{" "}
            {semPreco.slice(0, 4).map((i) => i.nome).join(", ")}
            {semPreco.length > 4 && ` e mais ${semPreco.length - 4}`}.
          </div>
          <Btn onClick={() => irPara("fornecedores")} size="sm" variant="ghost" icon={ChevronRight}>
            Cotar agora
          </Btn>
        </Card>
      )}

      <Card className="p-4 mb-4 flex items-center gap-3">
        <div className="flex items-center gap-2 px-3 py-2 border flex-1"
          style={{ borderColor: T.border, background: T.paper }}>
          <Search size={13} style={{ color: T.inkSoft }} />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar insumo..."
            className="flex-1 text-sm outline-none bg-transparent" style={{ color: T.ink }} />
        </div>
        <select value={catFiltro} onChange={(e) => setCatFiltro(e.target.value)}
          className="px-3 py-2 text-sm outline-none border"
          style={{ borderColor: T.border, background: T.paper, color: T.ink }}>
          <option value="">Todas categorias</option>
          {CATEGORIAS.filter((c) => c !== "Receitas-mãe").map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </Card>

      <div className="space-y-3">
        {Object.entries(grupos).map(([cat, itens]) => (
          <Card key={cat}>
            <div className="px-4 py-2 flex items-center justify-between"
              style={{ background: T.paperDark, borderBottom: `1px solid ${T.border}` }}>
              <h3 className="font-serif text-base" style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>
                {cat}
              </h3>
              <span className="text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>
                {itens.length} itens
              </span>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: `1px solid ${T.border}` }}>
                  <th className="text-left px-4 py-2 text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Insumo</th>
                  <th className="text-left px-4 py-2 text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Fornecedor</th>
                  <th className="text-right px-4 py-2 text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Preço</th>
                  <th className="text-right px-4 py-2 text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Cotações</th>
                  <th className="w-12"></th>
                </tr>
              </thead>
              <tbody>
                {itens.map((ins) => {
                  const forId = selecao[ins.id];
                  const forn = forId ? fornecedores.find((f) => f.id === forId) : null;
                  const preco = precoDoInsumo(ins.id, selecao, precos);
                  const numCot = Object.values(precos[ins.id] || {}).filter((v) => v != null).length;
                  return (
                    <tr key={ins.id} style={{ borderBottom: `1px solid ${T.border}40` }}>
                      <td className="px-4 py-2.5" style={{ color: T.ink }}>{ins.nome}</td>
                      <td className="px-4 py-2.5 text-xs">
                        {forn ? (
                          <span style={{ color: T.olive, fontFamily: "'Fraunces', serif", fontStyle: "italic" }}>
                            {forn.nome}
                          </span>
                        ) : (
                          <span style={{ color: T.brick }}>
                            <AlertCircle size={11} className="inline mr-1" />Sem fornecedor
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right"
                        style={{ color: preco == null ? T.brick : T.ink, fontFamily: "'Fraunces', serif" }}>
                        {preco != null ? `${fmtBRL(preco)}/${ins.unidadeBase}` : "sem preço"}
                      </td>
                      <td className="px-4 py-2.5 text-right text-xs" style={{ color: T.inkSoft }}>
                        {numCot} {numCot === 1 ? "fornecedor" : "fornecedores"}
                      </td>
                      <td className="px-2 py-2">
                        <IconBtn onClick={() => excluirInsumo(ins)} icon={Trash2} danger title="Excluir" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        ))}
        {filtrados.length === 0 && (
          <Card className="p-12 text-center text-sm italic" style={{ color: T.inkSoft }}>
            Nenhum insumo encontrado.
          </Card>
        )}
      </div>
    </>
  );
}

/* ============================================================================
   6. ESTOQUE — manual + importação da última lista + baixa via venda
============================================================================ */

function Estoque({ insumos, fornecedores, precos, selecao, estoque, setEstoque, historicoListas, vendas }) {
  const [busca, setBusca] = useState("");
  const [catFiltro, setCatFiltro] = useState("");
  const [mostrarSemEstoque, setMostrarSemEstoque] = useState(true);

  const insumosCotaveis = insumos;
  const filtrados = useMemo(() => {
    const q = busca.toLowerCase().trim();
    return insumosCotaveis.filter((i) => {
      if (catFiltro && i.categoria !== catFiltro) return false;
      if (!mostrarSemEstoque && (estoque[i.id] || 0) === 0) return false;
      return !q || i.nome.toLowerCase().includes(q);
    });
  }, [insumosCotaveis, busca, catFiltro, mostrarSemEstoque, estoque]);
  const grupos = useMemo(() => {
    const g = {};
    filtrados.forEach((i) => { if (!g[i.categoria]) g[i.categoria] = []; g[i.categoria].push(i); });
    return g;
  }, [filtrados]);

  const valorTotal = useMemo(() => {
    let total = 0;
    filtrados.forEach((i) => {
      const q = estoque[i.id] || 0;
      const p = precoDoInsumo(i.id, selecao, precos);
      if (p != null) total += q * p;
    });
    return total;
  }, [filtrados, estoque, selecao, precos]);

  const updateEstoque = (id, valor) => setEstoque({ ...estoque, [id]: Math.max(0, round2(valor)) });

  const ultimaLista = historicoListas[historicoListas.length - 1];

  const importarDaLista = () => {
    if (!ultimaLista) return alert("Nenhuma lista de compras no histórico.");
    sysConfirm(`Adicionar as quantidades da lista "${ultimaLista.nome}" ao estoque atual?`, () => {
      const novo = { ...estoque };
      Object.entries(ultimaLista.necessidades || {}).forEach(([id, qtd]) => {
        novo[id] = round2((novo[id] || 0) + qtd);
      });
      setEstoque(novo);
    });
  };

  const zerarTudo = () => { sysConfirm("Zerar todo o estoque?", () => setEstoque({})); };

  return (
    <>
      <SectionTitle kicker="Controle · Estoque atual" title="Magazzino"
        subtitle="Baixa automática nas vendas, ajustes manuais permitidos"
        action={
          <div className="flex gap-2">
            <Btn onClick={importarDaLista} icon={ArrowDownToLine} variant="ghost" disabled={!ultimaLista}>
              Importar última lista
            </Btn>
            <Btn onClick={zerarTudo} icon={RefreshCw} variant="ghost">Zerar</Btn>
          </div>
        }
      />

      <div className="grid grid-cols-4 gap-4 mb-6">
        <Stat label="Valor em estoque" value={fmtBRL(valorTotal)} accent={T.olive} />
        <Stat label="Itens estocados"
          value={insumosCotaveis.filter((i) => (estoque[i.id] || 0) > 0).length}
          sub={`de ${insumosCotaveis.length} cadastrados`} accent={T.brick} />
        <Stat label="Última lista" value={ultimaLista ? dataLegivel(ultimaLista.data) : "—"}
          sub={ultimaLista ? fmtBRL(ultimaLista.custoTotal) : "nenhuma"} accent={T.gold} />
        <Stat label="Vendas registradas" value={vendas.length} sub="baixa automática ativa" accent={T.oliveDark} />
      </div>

      <Card className="p-4 mb-4 flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 px-3 py-2 border flex-1 min-w-64"
          style={{ borderColor: T.border, background: T.paper }}>
          <Search size={13} style={{ color: T.inkSoft }} />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar insumo..."
            className="flex-1 text-sm outline-none bg-transparent" style={{ color: T.ink }} />
        </div>
        <select value={catFiltro} onChange={(e) => setCatFiltro(e.target.value)}
          className="px-3 py-2 text-sm outline-none border"
          style={{ borderColor: T.border, background: T.paper, color: T.ink }}>
          <option value="">Todas categorias</option>
          {CATEGORIAS.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <label className="inline-flex items-center gap-2 px-3 py-2 cursor-pointer"
          style={{ border: `1px solid ${T.border}`, background: T.paper }}>
          <input type="checkbox" checked={mostrarSemEstoque}
            onChange={(e) => setMostrarSemEstoque(e.target.checked)} style={{ accentColor: T.olive }} />
          <span className="text-[10px] tracking-widest uppercase" style={{ color: T.inkSoft }}>
            Mostrar zerados
          </span>
        </label>
      </Card>

      <div className="space-y-3">
        {Object.entries(grupos).map(([cat, itens]) => {
          const totCat = itens.reduce((a, i) => {
            const q = estoque[i.id] || 0;
            const p = precoDoInsumo(i.id, selecao, precos);
            return a + (p ? q * p : 0);
          }, 0);
          return (
            <Card key={cat}>
              <div className="px-4 py-2 flex items-center justify-between"
                style={{ background: T.paperDark, borderBottom: `1px solid ${T.border}` }}>
                <h3 className="font-serif text-base" style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>{cat}</h3>
                <span className="text-xs" style={{ color: T.olive, fontFamily: "'Fraunces', serif" }}>
                  {fmtBRL(totCat)}
                </span>
              </div>
              <table className="w-full text-sm table-fixed">
                <thead>
                  <tr style={{ borderBottom: `1px solid ${T.border}` }}>
                    <th className="w-2/5 text-left px-4 py-2 text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Insumo / Preparo</th>
                    <th className="w-1/5 text-center px-4 py-2 text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Qtd atual</th>
                    <th className="w-1/5 text-right px-4 py-2 text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Preço un.</th>
                    <th className="w-1/5 text-right px-4 py-2 text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {itens.map((ins) => {
                    const qtd = estoque[ins.id] || 0;
                    const preco = precoDoInsumo(ins.id, selecao, precos);
                    const valor = preco != null ? qtd * preco : null;
                    return (
                      <tr key={ins.id} style={{ borderBottom: `1px solid ${T.border}40` }}>
                        <td className="px-4 py-2.5" style={{ color: T.ink }}>
                          {ins.nome}
                          {qtd === 0 && (
                            <span className="ml-2 text-[10px]" style={{ color: T.brick }}>● zerado</span>
                          )}
                        </td>
                        <td className="px-4 py-2 text-center">
                          <div className="inline-flex items-center gap-2">
                            <input type="number" step={ins.unidadeBase === "kg" ? "0.01" : "1"} value={round2(qtd)}
                              onChange={(e) => updateEstoque(ins.id, parseFloat(e.target.value) || 0)}
                              className="w-20 px-2 py-1 text-sm outline-none border text-right"
                              style={{ borderColor: T.border, background: T.paper, color: T.ink, fontFamily: "'Fraunces', serif" }} />
                            <span className="text-[10px]" style={{ color: T.inkSoft }}>{ins.unidadeBase}</span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-right text-xs" style={{ color: T.inkSoft }}>
                          {preco != null ? fmtBRL(preco) : "—"}
                        </td>
                        <td className="px-4 py-2.5 text-right"
                          style={{ color: T.olive, fontFamily: "'Fraunces', serif" }}>
                          {valor != null ? fmtBRL(valor) : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>
          );
        })}
        {filtrados.length === 0 && (
          <Card className="p-12 text-center text-sm italic" style={{ color: T.inkSoft }}>
            Nenhum item para mostrar.
          </Card>
        )}
      </div>
    </>
  );
}

/* ============================================================================
   7. COMPRAS — lista semanal + filtro por fornecedor + histórico + export
============================================================================ */

function Compras({
  pizzas, insumos, fornecedores, precos, selecao,
  qtdSemanal, setQtdSemanal, qtdBebidas, setQtdBebidas,
  historicoListas, setHistoricoListas,
}) {
  const [filtroForn, setFiltroForn] = useState("todos");
  const [verHist, setVerHist] = useState(false);
  const [verLista, setVerLista] = useState(null);
  const [nomeListaSalvar, setNomeListaSalvar] = useState("");
  const [modoSalvar, setModoSalvar] = useState(false);

  const bebidas = insumos.filter((i) => i.categoria === "Bebidas");
  const totalPizzas = Object.values(qtdSemanal).reduce((a, b) => a + (b || 0), 0);
  const totalBebidas = Object.values(qtdBebidas).reduce((a, b) => a + (b || 0), 0);

  const faturamentoPizzas = pizzas.reduce((a, p) => a + p.precoVenda * (qtdSemanal[p.id] || 0), 0);
  const faturamentoBebidas = bebidas.reduce((a, b) => a + (b.precoVenda || 0) * (qtdBebidas[b.id] || 0), 0);
  const faturamentoTotal = faturamentoPizzas + faturamentoBebidas;

  const necessidades = useMemo(
    () => calcularNecessidades(qtdSemanal, qtdBebidas, pizzas, insumos),
    [qtdSemanal, qtdBebidas, pizzas, insumos]
  );
  const listaPorCategoria = useMemo(
    () => montarListaPorCategoria(necessidades, insumos, selecao, precos, fornecedores),
    [necessidades, insumos, selecao, precos, fornecedores]
  );

  const porFornecedor = useMemo(() => {
    const grupos = {};
    Object.entries(necessidades).forEach(([id, qtd]) => {
      if (qtd < 0.0001) return;
      const ins = insumos.find((i) => i.id === id);
      if (!ins) return;
      const forId = selecao[id] || "_sem";
      const forn = forId === "_sem" ? null : fornecedores.find((f) => f.id === forId);
      if (!grupos[forId]) grupos[forId] = { nome: forn?.nome || "Sem fornecedor", itens: [], total: 0 };
      const precoUn = precoDoInsumo(id, selecao, precos);
      const custo = precoUn != null ? precoUn * qtd : null;
      grupos[forId].itens.push({
        insumoId: id, nome: ins.nome, categoria: ins.categoria,
        unidade: ins.unidadeBase, qtd, precoUn, custo,
      });
      if (custo != null) grupos[forId].total += custo;
    });
    Object.values(grupos).forEach((g) => g.itens.sort((a, b) => (b.custo || 0) - (a.custo || 0)));
    return grupos;
  }, [necessidades, insumos, selecao, precos, fornecedores]);

  const totalCompra = Object.values(porFornecedor).reduce((a, g) => a + g.total, 0);

  const limparQuantitativos = () => {
    setQtdSemanal(pizzas.reduce((a, p) => ({ ...a, [p.id]: 0 }), {}));
    setQtdBebidas({});
  };
  const restaurarPadrao = () => {
    setQtdSemanal({ ...QTD_SEMANAL_DEFAULT });
    setQtdBebidas({ ...QTD_BEBIDAS_DEFAULT });
  };

  const salvarLista = () => {
    if (totalPizzas === 0 && totalBebidas === 0) return sysAlert("Defina quantitativos antes de salvar.");
    const nome = nomeListaSalvar.trim() || `Lista de ${dataLegivel(hoje())}`;
    const nova = {
      id: uid("L"), nome, data: hoje(),
      quantitativos: { pizzas: { ...qtdSemanal }, bebidas: { ...qtdBebidas } },
      necessidades: { ...necessidades },
      porFornecedor: JSON.parse(JSON.stringify(porFornecedor)),
      custoTotal: totalCompra,
      faturamentoPrevisto: faturamentoTotal,
    };
    setHistoricoListas([...historicoListas, nova]);
    setNomeListaSalvar("");
    setModoSalvar(false);
  };

  const carregarLista = (l) => {
    const qpz = { ...pizzas.reduce((a, p) => ({ ...a, [p.id]: 0 }), {}), ...(l.quantitativos?.pizzas || {}) };
    setQtdSemanal(qpz);
    setQtdBebidas({ ...(l.quantitativos?.bebidas || {}) });
    setVerHist(false);
  };

  const excluirLista = (l) => {
    sysConfirm(`Excluir a lista "${l.nome}"?`, () => {
      setHistoricoListas(historicoListas.filter((x) => x.id !== l.id));
    });
  };

  const exportarImpressao = () => {
    document.body.classList.add("print-mode");
    setTimeout(() => {
      window.print();
      setTimeout(() => document.body.classList.remove("print-mode"), 500);
    }, 50);
  };

  const copiarTexto = () => {
    let txt = `BELLA CASA — Lista de Compras\n${dataLegivel(hoje())}\n${totalPizzas} pizzas previstas · ${fmtBRL(totalCompra)} total\n\n`;
    if (filtroForn === "todos") {
      Object.entries(listaPorCategoria).forEach(([cat, dados]) => {
        txt += `▸ ${cat.toUpperCase()} — ${fmtBRL(dados.total)}\n`;
        dados.itens.forEach((it) => {
          txt += `  • ${it.nome} — ${formatarQtd(it.qtd, it.unidade)}`;
          if (it.fornecedorNome) txt += ` (${it.fornecedorNome})`;
          if (it.custo != null) txt += ` — ${fmtBRL(it.custo)}`;
          txt += `\n`;
        });
        txt += `\n`;
      });
    } else {
      const dados = porFornecedor[filtroForn];
      if (dados) {
        txt += `▸ ${dados.nome.toUpperCase()} — ${fmtBRL(dados.total)}\n`;
        dados.itens.forEach((it) => {
          txt += `  • ${it.nome} — ${formatarQtd(it.qtd, it.unidade)}`;
          if (it.custo != null) txt += ` — ${fmtBRL(it.custo)}`;
          txt += `\n`;
        });
      }
    }
    navigator.clipboard?.writeText(txt).then(
      () => sysAlert("Lista copiada para a área de transferência!"),
      () => sysAlert("Não foi possível copiar. Use o botão Imprimir.")
    );
  };

  const iconePorCategoria = {
    "Base (massa e estrutura)": Wheat, "Molhos e bases": Sprout,
    "Queijos e laticínios": Milk, "Carnes e proteínas": Beef,
    "Legumes e complementos": Sprout, Bebidas: GlassWater,
    "Consumíveis operacionais": Box, "Consumíveis de vendas": Box,
  };

  const fornecedoresParaFiltro = Object.keys(porFornecedor)
    .map((fid) => fid === "_sem"
      ? { id: "_sem", nome: "Sem fornecedor" }
      : fornecedores.find((f) => f.id === fid))
    .filter(Boolean);

  return (
    <>
      <SectionTitle kicker={`Planejamento · Semana de ${dataLegivel(hoje())}`}
        title="Lista della Settimana"
        subtitle="Defina a produção, a lista de compras é gerada automaticamente"
        action={
          <div className="flex gap-2">
            <Btn onClick={() => setVerHist(true)} icon={History} variant="ghost">
              Histórico ({historicoListas.length})
            </Btn>
            <Btn onClick={restaurarPadrao} icon={RefreshCw} variant="ghost" size="sm">Padrão</Btn>
            <Btn onClick={limparQuantitativos} variant="ghost" size="sm">Limpar</Btn>
          </div>
        }
      />

      <div className="grid grid-cols-4 gap-4 mb-6 no-print">
        <Stat label="Pizzas/semana" value={totalPizzas}
          sub={`${(totalPizzas / 4).toFixed(1)} pz/noite`} accent={T.brick} />
        <Stat label="Faturamento previsto" value={fmtBRL(faturamentoTotal)}
          sub={`pizzas + bebidas`} accent={T.olive} />
        <Stat label="Custo de compra" value={fmtBRL(totalCompra)}
          sub={`${Object.keys(porFornecedor).length} fornecedor(es)`} accent={T.gold} />
        <Stat label="Margem prevista"
          value={faturamentoTotal > 0 ? fmtN(((faturamentoTotal - totalCompra) / faturamentoTotal) * 100, 1) + "%" : "—"}
          sub={`${fmtBRL(faturamentoTotal - totalCompra)} bruto`} accent={T.oliveDark} />
      </div>

      <Card className="p-6 mb-6 no-print">
        <div className="flex items-baseline justify-between mb-4">
          <div>
            <div className="text-[10px] tracking-[0.3em] uppercase mb-1" style={{ color: T.brick }}>✦ Etapa 1</div>
            <h3 className="font-serif text-2xl" style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>
              Quantitativos da semana
            </h3>
          </div>
        </div>

        <div className="mb-5">
          <div className="text-[10px] tracking-[0.3em] uppercase mb-3" style={{ color: T.inkSoft }}>Pizzas</div>
          <div className="grid grid-cols-3 gap-3">
            {pizzas.map((p) => {
              const qtd = qtdSemanal[p.id] || 0;
              return (
                <div key={p.id}
                  className="p-3 border flex items-center justify-between gap-3"
                  style={{ borderColor: qtd > 0 ? p.cor : T.border, background: qtd > 0 ? p.cor + "08" : T.paper }}>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm truncate" style={{ color: T.ink }}>{p.nome}</div>
                    <div className="text-[10px]" style={{ color: T.inkSoft }}>
                      {fmtBRL(p.precoVenda)}
                      {qtd > 0 && (
                        <span style={{ color: p.cor, fontFamily: "'Fraunces', serif", fontWeight: 600 }}>
                          {" "}· {fmtBRL(qtd * p.precoVenda)}
                        </span>
                      )}
                    </div>
                  </div>
                  <Stepper value={qtd} onChange={(v) => setQtdSemanal({ ...qtdSemanal, [p.id]: v })} color={p.cor} size="sm" />
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <div className="text-[10px] tracking-[0.3em] uppercase mb-3" style={{ color: T.inkSoft }}>Bebidas</div>
          <div className="grid grid-cols-3 gap-3">
            {bebidas.map((b) => {
              const qtd = qtdBebidas[b.id] || 0;
              return (
                <div key={b.id}
                  className="p-3 border flex items-center justify-between gap-3"
                  style={{ borderColor: qtd > 0 ? T.olive : T.border, background: qtd > 0 ? T.olive + "08" : T.paper }}>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm truncate" style={{ color: T.ink }}>{b.nome}</div>
                    <div className="text-[10px]" style={{ color: T.inkSoft }}>venda {fmtBRL(b.precoVenda || 0)}</div>
                  </div>
                  <Stepper value={qtd} onChange={(v) => setQtdBebidas({ ...qtdBebidas, [b.id]: v })} color={T.olive} size="sm" />
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      <Card className="p-6 mb-4" id="lista-impressao-area">
        <div className="flex items-baseline justify-between mb-4 no-print">
          <div>
            <div className="text-[10px] tracking-[0.3em] uppercase mb-1" style={{ color: T.brick }}>
              ✦ Etapa 2 · Lista gerada
            </div>
            <h3 className="font-serif text-2xl" style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>
              {filtroForn === "todos"
                ? "Lista geral"
                : `Lista — ${fornecedoresParaFiltro.find((f) => f.id === filtroForn)?.nome || ""}`}
            </h3>
          </div>
          <div className="flex gap-2">
            <Btn onClick={copiarTexto} icon={ClipboardCopy} variant="ghost"
              disabled={totalPizzas === 0 && totalBebidas === 0}>
              Copiar texto
            </Btn>
            <Btn onClick={() => setModoSalvar(true)} icon={Save} variant="ghost"
              disabled={totalPizzas === 0 && totalBebidas === 0}>
              Salvar no histórico
            </Btn>
            <Btn onClick={exportarImpressao} icon={Printer} variant="primary"
              disabled={totalPizzas === 0 && totalBebidas === 0}>
              Imprimir / PDF
            </Btn>
          </div>
        </div>

        {fornecedoresParaFiltro.length > 0 && (
          <div className="flex gap-1 mb-5 flex-wrap no-print">
            <button onClick={() => setFiltroForn("todos")}
              className="px-3 py-1.5 text-[10px] tracking-widest uppercase transition-colors"
              style={{
                background: filtroForn === "todos" ? T.ink : "transparent",
                color: filtroForn === "todos" ? T.paper : T.ink,
                border: `1px solid ${filtroForn === "todos" ? T.ink : T.border}`,
              }}>
              Lista geral
            </button>
            {fornecedoresParaFiltro.map((f) => (
              <button key={f.id} onClick={() => setFiltroForn(f.id)}
                className="px-3 py-1.5 text-[10px] tracking-widest uppercase transition-colors"
                style={{
                  background: filtroForn === f.id ? T.ink : "transparent",
                  color: filtroForn === f.id ? T.paper : T.ink,
                  border: `1px solid ${filtroForn === f.id ? T.ink : T.border}`,
                }}>
                {f.nome} · {fmtBRL(porFornecedor[f.id]?.total || 0)}
              </button>
            ))}
          </div>
        )}

        {totalPizzas === 0 && totalBebidas === 0 ? (
          <div className="py-16 text-center no-print" style={{ color: T.inkSoft }}>
            <ShoppingCart size={32} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm italic" style={{ fontFamily: "'Fraunces', serif" }}>
              Defina quantitativos acima para gerar a lista.
            </p>
          </div>
        ) : (
          <div className="lista-impressao">
            <div className="print-only mb-6">
              <h2 className="font-serif text-3xl" style={{ fontFamily: "'Fraunces', serif", color: T.ink }}>
                Bella Casa — Lista de Compras
              </h2>
              <p className="text-sm" style={{ color: T.inkSoft }}>
                {dataLegivel(hoje())} · {totalPizzas} pizzas previstas · {fmtBRL(totalCompra)} total
                {filtroForn !== "todos" && ` · ${fornecedoresParaFiltro.find((f) => f.id === filtroForn)?.nome}`}
              </p>
            </div>

            {filtroForn === "todos" ? (
              <div className="space-y-5">
                {Object.entries(listaPorCategoria).map(([cat, dados]) => {
                  const Icon = iconePorCategoria[cat] || Package;
                  return (
                    <div key={cat}>
                      <div className="flex items-center justify-between py-2 mb-2"
                        style={{ borderBottom: `1px solid ${T.border}` }}>
                        <div className="flex items-center gap-2">
                          <Icon size={14} style={{ color: T.brick }} />
                          <h4 className="font-serif text-base" style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>{cat}</h4>
                          <span className="text-[10px]" style={{ color: T.inkSoft }}>· {dados.itens.length} itens</span>
                          {dados.parcial && <Pill color={T.brick}>parcial</Pill>}
                        </div>
                        <span className="font-serif text-lg" style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>
                          {fmtBRL(dados.total)}
                        </span>
                      </div>
                      <table className="w-full text-sm">
                        <tbody>
                          {dados.itens.map((it, i) => (
                            <tr key={i} style={{ borderBottom: `1px dashed ${T.border}30` }}>
                              <td className="py-1.5" style={{ color: T.ink }}>{it.nome}</td>
                              <td className="py-1.5 text-xs"
                                style={{ color: T.olive, fontFamily: "'Fraunces', serif" }}>
                                {formatarQtd(it.qtd, it.unidade)}
                              </td>
                              <td className="py-1.5 text-xs italic"
                                style={{ color: it.fornecedorNome ? T.inkSoft : T.brick }}>
                                {it.fornecedorNome || "sem fornecedor"}
                              </td>
                              <td className="py-1.5 text-right w-24"
                                style={{ fontFamily: "'Fraunces', serif",
                                  color: it.semPreco ? T.brick : T.inkSoft }}>
                                {it.semPreco ? "sem preço" : fmtBRL(it.custo)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })}
                <div className="pt-3 flex justify-between"
                  style={{ borderTop: `2px solid ${T.ink}` }}>
                  <span className="text-xs uppercase tracking-widest" style={{ color: T.ink }}>Total da compra</span>
                  <span className="font-serif text-2xl"
                    style={{ color: T.brick, fontFamily: "'Fraunces', serif" }}>{fmtBRL(totalCompra)}</span>
                </div>
              </div>
            ) : (
              <div>
                {porFornecedor[filtroForn] ? (
                  <table className="w-full text-sm">
                    <thead>
                      <tr style={{ borderBottom: `1px solid ${T.border}` }}>
                        <th className="text-left py-2 text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Insumo</th>
                        <th className="text-left py-2 text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Categoria</th>
                        <th className="text-right py-2 text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Quantidade</th>
                        <th className="text-right py-2 text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Preço un.</th>
                        <th className="text-right py-2 text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {porFornecedor[filtroForn].itens.map((it, i) => (
                        <tr key={i} style={{ borderBottom: `1px dashed ${T.border}30` }}>
                          <td className="py-2" style={{ color: T.ink }}>{it.nome}</td>
                          <td className="py-2 text-xs" style={{ color: T.inkSoft }}>{it.categoria}</td>
                          <td className="py-2 text-right text-xs"
                            style={{ color: T.olive, fontFamily: "'Fraunces', serif" }}>
                            {formatarQtd(it.qtd, it.unidade)}
                          </td>
                          <td className="py-2 text-right text-xs"
                            style={{ color: T.inkSoft, fontFamily: "'Fraunces', serif" }}>
                            {it.precoUn != null ? fmtBRL(it.precoUn) : "—"}
                          </td>
                          <td className="py-2 text-right"
                            style={{ fontFamily: "'Fraunces', serif", color: it.custo == null ? T.brick : T.ink }}>
                            {it.custo != null ? fmtBRL(it.custo) : "sem preço"}
                          </td>
                        </tr>
                      ))}
                      <tr style={{ background: T.paperDark }}>
                        <td colSpan="4" className="py-3 px-2 text-xs uppercase tracking-wider" style={{ color: T.ink }}>
                          Total do fornecedor
                        </td>
                        <td className="py-3 text-right font-serif text-xl"
                          style={{ color: T.brick, fontFamily: "'Fraunces', serif" }}>
                          {fmtBRL(porFornecedor[filtroForn].total)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                ) : (
                  <div className="text-sm italic" style={{ color: T.inkSoft }}>Sem itens.</div>
                )}
              </div>
            )}
          </div>
        )}
      </Card>

      <Modal open={modoSalvar} onClose={() => setModoSalvar(false)}
        kicker="Histórico" title="Salvar lista de compras"
        actions={<>
          <Btn onClick={() => setModoSalvar(false)} variant="ghost">Cancelar</Btn>
          <Btn onClick={salvarLista} variant="primary" icon={Save}>Salvar</Btn>
        </>}
      >
        <TextField label="Nome da lista" value={nomeListaSalvar} onChange={setNomeListaSalvar} />
        <div className="mt-4 p-4" style={{ background: T.paperDark }}>
          <div className="text-[10px] tracking-widest uppercase mb-2" style={{ color: T.inkSoft }}>Resumo</div>
          <div className="text-sm" style={{ color: T.ink }}>
            <strong>{totalPizzas} pizzas</strong> · {totalBebidas} bebidas ·{" "}
            <span style={{ color: T.brick, fontFamily: "'Fraunces', serif" }}>{fmtBRL(totalCompra)}</span> em compras ·{" "}
            <span style={{ color: T.olive, fontFamily: "'Fraunces', serif" }}>{fmtBRL(faturamentoTotal)}</span> previsto
          </div>
        </div>
      </Modal>

      <Modal open={verHist} onClose={() => setVerHist(false)}
        kicker={`${historicoListas.length} listas salvas`} title="Histórico de listas"
        width="max-w-4xl"
      >
        {historicoListas.length === 0 ? (
          <div className="py-12 text-center text-sm italic" style={{ color: T.inkSoft }}>
            Nenhuma lista salva ainda.
          </div>
        ) : (
          <div className="space-y-2">
            {[...historicoListas].reverse().map((l) => (
              <Card key={l.id} className="p-4 flex items-center justify-between">
                <div className="flex-1">
                  <div className="text-sm font-medium" style={{ color: T.ink }}>{l.nome}</div>
                  <div className="text-[10px]" style={{ color: T.inkSoft }}>
                    {dataLegivel(l.data)} ·{" "}
                    {Object.values(l.quantitativos?.pizzas || {}).reduce((a, b) => a + (b || 0), 0)} pizzas ·{" "}
                    <span style={{ color: T.olive, fontFamily: "'Fraunces', serif" }}>
                      faturamento {fmtBRL(l.faturamentoPrevisto || 0)}
                    </span>
                  </div>
                </div>
                <div className="font-serif text-lg mr-3"
                  style={{ color: T.brick, fontFamily: "'Fraunces', serif" }}>
                  {fmtBRL(l.custoTotal)}
                </div>
                <div className="flex gap-1">
                  <IconBtn onClick={() => setVerLista(l)} icon={Eye} title="Ver detalhes" />
                  <IconBtn onClick={() => carregarLista(l)} icon={ArrowUpFromLine} title="Carregar" />
                  <IconBtn onClick={() => excluirLista(l)} icon={Trash2} danger title="Excluir" />
                </div>
              </Card>
            ))}
          </div>
        )}
      </Modal>

      <Modal open={!!verLista} onClose={() => setVerLista(null)}
        kicker={verLista ? dataLegivel(verLista.data) : ""} title={verLista?.nome || ""}
        width="max-w-3xl">
        {verLista && (
          <div>
            <div className="grid grid-cols-3 gap-3 mb-5">
              <Stat label="Total compra" value={fmtBRL(verLista.custoTotal)} accent={T.brick} />
              <Stat label="Faturamento" value={fmtBRL(verLista.faturamentoPrevisto || 0)} accent={T.olive} />
              <Stat label="Pizzas"
                value={Object.values(verLista.quantitativos?.pizzas || {}).reduce((a, b) => a + (b || 0), 0)}
                accent={T.gold} />
            </div>
            <div className="space-y-3">
              {Object.entries(verLista.porFornecedor || {}).map(([fid, dados]) => (
                <Card key={fid} className="p-4">
                  <div className="flex items-baseline justify-between mb-2">
                    <h4 className="font-serif text-lg" style={{ fontFamily: "'Fraunces', serif", color: T.ink }}>
                      {dados.nome}
                    </h4>
                    <span style={{ color: T.brick, fontFamily: "'Fraunces', serif" }}>{fmtBRL(dados.total)}</span>
                  </div>
                  <div className="text-xs space-y-1" style={{ color: T.inkSoft }}>
                    {dados.itens.map((i, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>{i.nome}</span>
                        <span style={{ color: T.olive }}>{formatarQtd(i.qtd, i.unidade)}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

/* ============================================================================
   8. VENDAS — registro com baixa automática de estoque
============================================================================ */

function Vendas({ pizzas, insumos, vendas, setVendas, estoque, setEstoque, selecao, precos }) {
  const [pedidosAbertos, setPedidosAbertos] = useState([]);
  const [lojaInfo] = usePersistedState("bellacasa:loja", { endereco: '', telefone: '' });

  useEffect(() => {
    let cancelled = false;
    const fetchPedidos = async () => {
      const { data } = await supabase.from('pedidos').select('*').order('created_at', { ascending: true });
      if (!cancelled && data) setPedidosAbertos(data);
    };
    fetchPedidos();

    const channel = supabase.channel('pedidos_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setPedidosAbertos(prev => [...prev, payload.new]);
        } else if (payload.eventType === 'UPDATE') {
          setPedidosAbertos(prev => prev.map(p => p.id === payload.new.id ? payload.new : p));
        } else if (payload.eventType === 'DELETE') {
          setPedidosAbertos(prev => prev.filter(p => p.id !== payload.old.id));
        }
      })
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, []);
  const [tab, setTab] = useState('live'); // 'live' | 'historico'
  const [novaVenda, setNovaVenda] = useState(null);
  const [vendaDetalhe, setVendaDetalhe] = useState(null);
  
  // Filtros Histórico
  const [filtroTelefone, setFiltroTelefone] = useState('');
  const [filtroNome, setFiltroNome] = useState('');

  const bebidas = insumos.filter((i) => i.categoria === "Bebidas");

  const abrirNovaVenda = () => {
    setNovaVenda({ id: uid("v"), data: hoje(), pizzas: {}, bebidas: {}, formaPgto: "PIX" });
  };

  const calcularTotalVenda = (v) => {
    let total = 0;
    Object.entries(v.pizzas || {}).forEach(([pid, q]) => {
      const p = pizzas.find((x) => x.id === pid);
      if (p) total += p.precoVenda * q;
    });
    Object.entries(v.bebidas || {}).forEach(([bid, q]) => {
      const b = insumos.find((i) => i.id === bid);
      if (b) total += (b.precoVenda || 0) * q;
    });
    return total;
  };

  const registrarVenda = async () => {
    if (!novaVenda) return;
    const total = calcularTotalVenda(novaVenda);
    const totQtd = Object.values(novaVenda.pizzas).reduce((a, b) => a + (b || 0), 0) +
                   Object.values(novaVenda.bebidas).reduce((a, b) => a + (b || 0), 0);
    if (totQtd === 0) return sysAlert("Adicione ao menos uma pizza ou bebida.");

    const acc = {};
    Object.entries(novaVenda.pizzas).forEach(([pid, q]) => {
      const p = pizzas.find((x) => x.id === pid);
      if (!p) return;
      p.ingredientes.forEach((ing) => expandir(ing.insumoId, ing.qtd * q, insumos, acc, estoque));
    });
    Object.entries(novaVenda.bebidas).forEach(([bid, q]) => { acc[bid] = (acc[bid] || 0) + q; });
    const totalPizzasVenda = Object.values(novaVenda.pizzas).reduce((a, b) => a + (b || 0), 0);
    if (totalPizzasVenda > 0) {
      acc["c-caixa-pizza"] = (acc["c-caixa-pizza"] || 0) + totalPizzasVenda;
      acc["c-sacola"] = (acc["c-sacola"] || 0) + totalPizzasVenda;
    }

    const novoEstoque = { ...estoque };
    Object.entries(acc).forEach(([id, qtd]) => {
      novoEstoque[id] = Math.max(0, (novoEstoque[id] || 0) - qtd);
    });

    setEstoque(novoEstoque);
    const vDB = { ...novaVenda, total, baixaEstoque: acc, cliente: 'Venda Balcão', telefone: '' };
    setVendas([...vendas, vDB]);
    await supabase.from('vendas').insert({
       id: vDB.id, data: vDB.data, cliente: vDB.cliente, telefone: vDB.telefone,
       pizzas: vDB.pizzas, bebidas: vDB.bebidas, total: vDB.total,
       forma_pgto: vDB.formaPgto, baixa_estoque: vDB.baixaEstoque
    });
    setNovaVenda(null);
  };

  const excluirVenda = (v) => {
    sysConfirm("Excluir esta venda? O estoque será restaurado.", async () => {
      const novoEstoque = { ...estoque };
      Object.entries(v.baixaEstoque || {}).forEach(([id, qtd]) => {
        novoEstoque[id] = (novoEstoque[id] || 0) + qtd;
      });
      setEstoque(novoEstoque);
      setVendas(vendas.filter((x) => x.id !== v.id));
      await supabase.from('vendas').delete().eq('id', v.id);
    });
  };

  const total7d = useMemo(() => {
    const limite = new Date();
    limite.setDate(limite.getDate() - 7);
    return vendas.filter((v) => new Date(v.data) >= limite)
      .reduce((a, b) => a + (b.total || 0), 0);
  }, [vendas]);

  const imprimirPedido = (pedido) => {
    let printWin = window.open('', '_blank');
    printWin.document.write(`
      <html>
        <head>
          <title>Pedido ${pedido.id}</title>
          <style>
            body { font-family: monospace; width: 300px; margin: 0 auto; padding: 10px; color: #000; }
            .header { text-align: center; border-bottom: 1px dashed #000; padding-bottom: 10px; margin-bottom: 10px; }
            .item { display: flex; justify-content: space-between; margin-bottom: 5px; }
            .totals { border-top: 1px dashed #000; padding-top: 10px; margin-top: 10px; }
            .address { border-top: 1px dashed #000; padding-top: 10px; margin-top: 10px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>BELLA CASA</h2>
            <p>Pedido: ${pedido.id}</p>
            <p>Data: ${new Date(pedido.created_at || pedido.data || Date.now()).toLocaleString()}</p>
          </div>
          <div>
            <b>Cliente:</b> ${pedido.cliente}<br>
            <b>Tel:</b> ${pedido.telefone}
          </div>
          <br>
          <div class="items">
            ${pedido.itens.map(i => `<div class="item"><span>${i.qtd}x ${i.nome}</span></div>`).join('')}
          </div>
          ${pedido.endereco.observacoes ? `<div style="margin-top: 10px; border: 1px solid #000; padding: 5px;"><b>OBS:</b> ${pedido.endereco.observacoes}</div>` : ''}
          <div class="totals">
            <div class="item"><span>Subtotal:</span><span>R$ ${pedido.subtotal.toFixed(2)}</span></div>
            <div class="item"><span>Taxa:</span><span>R$ ${(pedido.taxa_entrega || 0).toFixed(2)}</span></div>
            <div class="item"><b>Total:</b><b>R$ ${pedido.total.toFixed(2)}</b></div>
            <div class="item" style="margin-top:5px;"><b>Pagamento:</b></div>
            <div>${pedido.pagamento}</div>
          </div>
          <div class="address">
            <b>Endereço:</b><br>
            ${pedido.endereco.tipoPedido === 'retirada' ? 'RETIRADA NO BALCÃO' : 
             `${pedido.endereco.rua || ''}, ${pedido.endereco.numero || ''}<br>
             ${pedido.endereco.complemento ? 'Comp: ' + pedido.endereco.complemento + '<br>' : ''}
             Bairro: ${pedido.endereco.bairro || ''}`
            }
          </div>
          <br><br><br>
        </body>
      </html>
    `);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => { printWin.print(); printWin.close(); }, 500);
  };

  // --- LOGICA DE PEDIDOS AO VIVO (LIVE) ---
  
  const atualizarStatusPedido = async (pedido, novoStatus) => {
    const atualizados = pedidosAbertos.map(p => p.id === pedido.id ? { ...p, status: novoStatus } : p);
    setPedidosAbertos(atualizados);
    await supabase.from('pedidos').update({ status: novoStatus }).eq('id', pedido.id);
  };

  const enviarWhatsApp = (telefone, msg) => {
    if (!telefone) return;
    const num = telefone.replace(/\D/g, '');
    
    if (lojaInfo?.whatsappModo === 'app') {
      window.location.href = `whatsapp://send?phone=55${num}&text=${encodeURIComponent(msg)}`;
      return;
    }

    const url = `https://web.whatsapp.com/send?phone=55${num}&text=${encodeURIComponent(msg)}`;
    const a = document.createElement('a');
    a.href = url;
    a.target = 'wa_admin_tab';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const confirmarPedido = async (pedido) => {
    // Envia WA antes do await para o navegador não bloquear a reciclagem da aba
    const msg = `Olá ${pedido.cliente}! Seu pedido ${pedido.id} foi confirmado e já está sendo preparado pelo nosso pizzaiolo! 🍕🔥 Tempo estimado: 40-50 minutos.`;
    enviarWhatsApp(pedido.telefone, msg);

    // Baixa Estoque
    const acc = {};
    let totalPizzasVenda = 0;
    pedido.itens.forEach(item => {
      const p = pizzas.find(x => x.id === item.id);
      if (p) {
         p.ingredientes.forEach((ing) => expandir(ing.insumoId, ing.qtd * item.qtd, insumos, acc, estoque));
         totalPizzasVenda += item.qtd;
      } else {
         acc[item.id] = round2((acc[item.id] || 0) + item.qtd);
      }
    });
    if (totalPizzasVenda > 0) {
      acc["c-caixa-pizza"] = round2((acc["c-caixa-pizza"] || 0) + totalPizzasVenda);
      acc["c-sacola"] = round2((acc["c-sacola"] || 0) + totalPizzasVenda);
    }
    
    const novoEstoque = { ...estoque };
    Object.entries(acc).forEach(([id, qtd]) => {
      novoEstoque[id] = Math.max(0, round2((novoEstoque[id] || 0) - qtd));
    });
    setEstoque(novoEstoque);
    
    // Atualiza status com baixa_estoque salva
    const atualizados = pedidosAbertos.map(p => p.id === pedido.id ? { ...p, status: 'EM_PREPARO', baixa_estoque: acc } : p);
    setPedidosAbertos(atualizados);
    await supabase.from('pedidos').update({ status: 'EM_PREPARO', baixa_estoque: acc }).eq('id', pedido.id);
  };

  const despacharPedido = (pedido) => {
    atualizarStatusPedido(pedido, 'EM_ENTREGA');
    const msg = `Opa ${pedido.cliente}! O motoboy acabou de sair com o seu pedido ${pedido.id}! 🛵💨 Prepare a mesa!`;
    enviarWhatsApp(pedido.telefone, msg);
  };

  const finalizarPedido = async (pedido) => {
    // Remove do Live
    setPedidosAbertos(pedidosAbertos.filter(p => p.id !== pedido.id));
    await supabase.from('pedidos').delete().eq('id', pedido.id);
    
    // Converte e insere no Historico/Vendas
    const pz = {}; const bb = {};
    pedido.itens.forEach(item => {
       const isPz = pizzas.find(x => x.id === item.id);
       if (isPz) pz[item.id] = item.qtd;
       else bb[item.id] = item.qtd;
    });
    
    const vendaHistorico = {
       id: pedido.id,
       data: pedido.data || (pedido.created_at ? pedido.created_at.substring(0, 10) : new Date().toISOString().substring(0, 10)),
       cliente: pedido.cliente,
       telefone: pedido.telefone,
       pizzas: pz,
       bebidas: bb,
       total: pedido.total,
       formaPgto: pedido.pagamento,
       baixaEstoque: pedido.baixa_estoque || {}
    };
    setVendas([...vendas, vendaHistorico]);
    await supabase.from('vendas').insert({
       id: vendaHistorico.id, data: vendaHistorico.data, cliente: vendaHistorico.cliente,
       telefone: vendaHistorico.telefone, pizzas: vendaHistorico.pizzas, bebidas: vendaHistorico.bebidas,
       total: vendaHistorico.total, forma_pgto: vendaHistorico.formaPgto, baixa_estoque: vendaHistorico.baixaEstoque
    });
  };
  
  const cancelarPedidoLive = (pedido) => {
     sysConfirm("Cancelar este pedido recebido do site? (O estoque não foi alterado se ele não foi confirmado)", async () => {
         setPedidosAbertos(pedidosAbertos.filter(p => p.id !== pedido.id));
         await supabase.from('pedidos').delete().eq('id', pedido.id);
     });
  };

  const vendasFiltradas = vendas.filter(v => {
     if (filtroTelefone && !(v.telefone || '').includes(filtroTelefone)) return false;
     if (filtroNome && !(v.cliente || '').toLowerCase().includes(filtroNome.toLowerCase())) return false;
     return true;
  });

  return (
    <>
      <SectionTitle kicker="Controle · Pedidos e Vendas" title="Gestão de Vendas"
        subtitle="Gerencie pedidos recebidos online e registre vendas de balcão" />

      <div className="flex border-b mb-6" style={{ borderColor: T.border }}>
        <button onClick={() => setTab('live')} className={`px-6 py-3 font-bold text-sm tracking-wide ${tab === 'live' ? 'border-b-2' : 'opacity-50'}`} style={{ borderColor: T.brick, color: tab === 'live' ? T.brick : T.ink }}>
          Pedidos ao Vivo ({pedidosAbertos.length})
        </button>
        <button onClick={() => setTab('historico')} className={`px-6 py-3 font-bold text-sm tracking-wide ${tab === 'historico' ? 'border-b-2' : 'opacity-50'}`} style={{ borderColor: T.brick, color: tab === 'historico' ? T.brick : T.ink }}>
          Histórico e Caixa
        </button>
      </div>

      {tab === 'live' && (
         <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-24">
            {['NOVO', 'EM_PREPARO', 'EM_ENTREGA'].map(status => {
               const pedidosStatus = pedidosAbertos.filter(p => p.status === status);
               const cols = { NOVO: 'Novos Recebidos', EM_PREPARO: 'Na Cozinha', EM_ENTREGA: 'Saiu para Entrega' };
               const bg = { NOVO: T.brick+'10', EM_PREPARO: T.gold+'10', EM_ENTREGA: T.olive+'10' };
               const bd = { NOVO: T.brick, EM_PREPARO: T.gold, EM_ENTREGA: T.olive };
               return (
                  <div key={status} className="rounded-xl border p-4 flex flex-col gap-4" style={{ background: bg[status], borderColor: T.border }}>
                     <h3 className="font-bold text-lg text-center pb-2 border-b" style={{ borderColor: bd[status] }}>{cols[status]} ({pedidosStatus.length})</h3>
                     {pedidosStatus.map(p => (
                        <div key={p.id} className="bg-white p-4 rounded shadow-sm border" style={{ borderColor: T.border }}>
                           <div className="flex justify-between items-start mb-2">
                              <div className="font-bold">{p.id}</div>
                              <div className="text-xs font-bold px-2 py-1 rounded bg-gray-100">{p.pagamento}</div>
                           </div>
                           <div className="text-sm font-bold">{p.cliente} <span className="opacity-60 text-xs font-normal">({p.telefone})</span></div>
                           <div className="text-xs opacity-80 mb-2">{p.endereco.rua}, {p.endereco.numero} - {p.endereco.bairro}</div>
                           <div className="text-xs mb-3 space-y-1">
                              {p.itens.map(i => (
                                 <div key={i.id} className="flex justify-between"><span>{i.qtd}x {i.nome}</span></div>
                              ))}
                           </div>
                           {p.endereco.observacoes && (
                              <div className="text-xs mb-3 p-2 rounded bg-amber-50 text-amber-900 border border-amber-200">
                                 <strong>OBS:</strong> {p.endereco.observacoes}
                              </div>
                           )}
                           <div className="flex justify-between font-bold border-t pt-2 mb-4" style={{ borderColor: T.border }}>
                              <span>Total</span>
                              <span style={{ color: T.brick }}>{fmtBRL(p.total)}</span>
                           </div>

                           <div className="flex gap-2 mb-4">
                              <button onClick={() => imprimirPedido(p)} className="flex-1 py-1.5 rounded text-xs font-bold border flex items-center justify-center gap-1" style={{ borderColor: T.border, color: T.ink }}>
                                🖨️ Imprimir
                              </button>
                              {p.endereco.tipoPedido !== 'retirada' && (
                                 <button onClick={() => {
                                    const dest = encodeURIComponent(`${p.endereco.rua}, ${p.endereco.numero} - ${p.endereco.bairro}, ${lojaInfo.cidade || ''}`);
                                    const orig = encodeURIComponent(lojaInfo.endereco || '');
                                    window.open(`https://www.google.com/maps/dir/?api=1&origin=${orig}&destination=${dest}`, '_blank');
                                 }} className="flex-1 py-1.5 rounded text-xs font-bold border flex items-center justify-center gap-1" style={{ borderColor: T.border, color: T.ink }}>
                                   📍 Rota
                                 </button>
                              )}
                           </div>
                           
                           <div className="flex flex-col gap-2">
                              {status === 'NOVO' && (
                                 <>
                                   <button onClick={() => confirmarPedido(p)} className="w-full py-2 rounded text-white font-bold text-sm bg-blue-600 transition-opacity hover:opacity-90">Confirmar e Ir p/ Forno</button>
                                   <button onClick={() => cancelarPedidoLive(p)} className="w-full py-2 rounded text-red-700 font-bold text-sm border transition-colors hover:bg-red-50" style={{ borderColor: T.border }}>Recusar Pedido</button>
                                 </>
                              )}
                              {status === 'EM_PREPARO' && (
                                 <button onClick={() => despacharPedido(p)} className="w-full py-2 rounded text-white font-bold text-sm bg-amber-600 transition-opacity hover:opacity-90">Despachar para Entrega</button>
                              )}
                              {status === 'EM_ENTREGA' && (
                                 <button onClick={() => finalizarPedido(p)} className="w-full py-2 rounded text-white font-bold text-sm bg-green-700 transition-opacity hover:opacity-90">Recebido! Finalizar Venda</button>
                              )}
                           </div>
                        </div>
                     ))}
                  </div>
               );
            })}
         </div>
      )}

      {tab === 'historico' && (
        <>
          <div className="grid grid-cols-4 gap-4 mb-6">
            <Stat label="Vendas totais" value={vendas.length} accent={T.brick} />
            <Stat label="Faturamento total" value={fmtBRL(vendas.reduce((a, v) => a + (v.total || 0), 0))} accent={T.olive} />
            <Stat label="Últimos 7 dias" value={fmtBRL(total7d)} accent={T.gold} />
            <Stat label="Ticket médio"
              value={vendas.length ? fmtBRL(vendas.reduce((a, v) => a + (v.total || 0), 0) / vendas.length) : "—"}
              accent={T.oliveDark} />
          </div>

          <div className="flex items-center gap-4 mb-4">
             <input type="text" placeholder="Filtrar por Telefone..." value={filtroTelefone} onChange={e => setFiltroTelefone(e.target.value)} className="px-3 py-2 border rounded text-sm w-48" />
             <input type="text" placeholder="Filtrar por Nome..." value={filtroNome} onChange={e => setFiltroNome(e.target.value)} className="px-3 py-2 border rounded text-sm w-48" />
             <Btn onClick={abrirNovaVenda} icon={Plus} variant="primary">Nova Venda Manual</Btn>
          </div>

          <Card className="mb-24">
            {vendasFiltradas.length === 0 ? (
              <div className="py-12 text-center text-sm italic" style={{ color: T.inkSoft }}>
                Nenhuma venda encontrada no histórico.
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ background: T.paperDark, borderBottom: `1px solid ${T.border}` }}>
                    <th className="text-left px-4 py-3 text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Data</th>
                    <th className="text-left px-4 py-3 text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Cliente</th>
                    <th className="text-left px-4 py-3 text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Itens</th>
                    <th className="text-right px-4 py-3 text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Total</th>
                    <th className="text-right px-4 py-3 text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>Pgto</th>
                    <th className="w-12"></th>
                  </tr>
                </thead>
                <tbody>
                  {[...vendasFiltradas].reverse().map((v) => {
                    const totPizzas = Object.values(v.pizzas || {}).reduce((a, b) => a + b, 0);
                    const totBeb = Object.values(v.bebidas || {}).reduce((a, b) => a + b, 0);
                    return (
                      <tr key={v.id} style={{ borderBottom: `1px solid ${T.border}40` }}>
                        <td className="px-4 py-2.5" style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>
                          {dataLegivel(v.data)}
                        </td>
                        <td className="px-4 py-2.5 text-xs" style={{ color: T.inkSoft }}>
                          <span className="font-bold">{v.cliente || 'Balcão'}</span>
                          {v.telefone && <span className="block opacity-60 text-[10px]">{v.telefone}</span>}
                        </td>
                        <td className="px-4 py-2.5 text-xs" style={{ color: T.inkSoft }}>
                          {totPizzas} pizzas · {totBeb} bebidas
                        </td>
                        <td className="px-4 py-2.5 text-right" style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>
                          {fmtBRL(v.total || 0)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <Pill color={v.formaPgto === "PIX" ? T.olive : v.formaPgto === "Crédito" ? T.brick : T.gold}>
                            {v.formaPgto}
                          </Pill>
                        </td>
                        <td className="px-2 flex gap-1 justify-end">
                          <IconBtn onClick={() => setVendaDetalhe(v)} icon={Eye} title="Detalhes" />
                          <IconBtn onClick={() => excluirVenda(v)} icon={Trash2} danger title="Excluir" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </Card>

          <Modal open={!!novaVenda} onClose={() => setNovaVenda(null)}
            kicker="Registrar venda" title="Nova venda Manual" width="max-w-2xl"
            actions={<>
              <Btn onClick={() => setNovaVenda(null)} variant="ghost">Cancelar</Btn>
              <Btn onClick={registrarVenda} icon={Check} variant="primary">Registrar e baixar estoque</Btn>
            </>}
          >
            {novaVenda && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <TextField label="Data" type="date" value={novaVenda.data}
                    onChange={(v) => setNovaVenda({ ...novaVenda, data: v })} />
                  <div>
                    <div className="text-[10px] tracking-widest uppercase mb-1.5" style={{ color: T.inkSoft }}>
                      Forma de pagamento
                    </div>
                    <select value={novaVenda.formaPgto}
                      onChange={(e) => setNovaVenda({ ...novaVenda, formaPgto: e.target.value })}
                      className="w-full px-3 py-2 text-sm outline-none border"
                      style={{ borderColor: T.border, background: T.paper, color: T.ink }}>
                      <option>PIX</option>
                      <option>Débito</option>
                      <option>Crédito</option>
                      <option>Dinheiro</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="text-[10px] tracking-[0.3em] uppercase mb-2" style={{ color: T.brick }}>✦ Pizzas</div>
                  <div className="grid grid-cols-2 gap-2">
                    {pizzas.map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-3 p-2 border"
                        style={{ borderColor: T.border, background: T.paper }}>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs truncate" style={{ color: T.ink }}>{p.nome}</div>
                          <div className="text-[10px]" style={{ color: T.inkSoft }}>{fmtBRL(p.precoVenda)}</div>
                        </div>
                        <Stepper value={novaVenda.pizzas[p.id] || 0}
                          onChange={(v) => setNovaVenda({ ...novaVenda, pizzas: { ...novaVenda.pizzas, [p.id]: v } })}
                          color={p.cor} size="sm" />
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] tracking-[0.3em] uppercase mb-2" style={{ color: T.olive }}>✦ Bebidas</div>
                  <div className="grid grid-cols-2 gap-2">
                    {bebidas.map((b) => (
                      <div key={b.id} className="flex items-center justify-between gap-3 p-2 border"
                        style={{ borderColor: T.border, background: T.paper }}>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs truncate" style={{ color: T.ink }}>{b.nome}</div>
                          <div className="text-[10px]" style={{ color: T.inkSoft }}>{fmtBRL(b.precoVenda || 0)}</div>
                        </div>
                        <Stepper value={novaVenda.bebidas[b.id] || 0}
                          onChange={(v) => setNovaVenda({ ...novaVenda, bebidas: { ...novaVenda.bebidas, [b.id]: v } })}
                          color={T.olive} size="sm" />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-4 flex items-center justify-between"
                  style={{ background: T.ink, color: T.paper }}>
                  <div className="text-[10px] tracking-widest uppercase" style={{ color: T.cream }}>
                    Total da venda
                  </div>
                  <div className="font-serif text-3xl"
                    style={{ color: T.gold, fontFamily: "'Fraunces', serif" }}>
                    {fmtBRL(calcularTotalVenda(novaVenda))}
                  </div>
                </div>

                <div className="p-3 text-xs italic"
                  style={{ background: T.olive + "15", borderLeft: `3px solid ${T.olive}`, color: T.ink }}>
                  Ao registrar, o estoque será reduzido automaticamente conforme as receitas das pizzas vendidas.
                </div>
              </div>
            )}
          </Modal>

          <Modal open={!!vendaDetalhe} onClose={() => setVendaDetalhe(null)} kicker="Consulta" title={`Detalhes do Pedido ${vendaDetalhe?.id || ''}`} width="max-w-md">
             {vendaDetalhe && (
                 <div className="space-y-4 text-sm" style={{ color: T.ink }}>
                    <div className="flex justify-between border-b pb-2" style={{ borderColor: T.border }}>
                       <span className="font-bold">Data</span>
                       <span>{dataLegivel(vendaDetalhe.data)}</span>
                    </div>
                    <div className="flex justify-between border-b pb-2" style={{ borderColor: T.border }}>
                       <span className="font-bold">Cliente</span>
                       <div className="text-right">
                          <span className="block">{vendaDetalhe.cliente || 'Venda Balcão'}</span>
                          {vendaDetalhe.telefone && <span className="opacity-60 text-xs">{vendaDetalhe.telefone}</span>}
                       </div>
                    </div>
                    <div>
                       <span className="font-bold border-b pb-2 mb-2 block uppercase text-[10px] tracking-wider" style={{ color: T.brick, borderColor: T.border }}>Itens (Pizzas)</span>
                       {Object.keys(vendaDetalhe.pizzas || {}).length === 0 && <span className="opacity-50 italic text-xs">Nenhuma pizza</span>}
                       {Object.entries(vendaDetalhe.pizzas || {}).map(([pid, q]) => (
                          <div key={pid} className="flex justify-between py-1 border-b border-dashed" style={{ borderColor: T.border+'80' }}>
                             <span>{q}x {pizzas.find(p => p.id === pid)?.nome || 'Pizza excluída'}</span>
                          </div>
                       ))}
                    </div>
                    <div>
                       <span className="font-bold border-b pb-2 mb-2 block uppercase text-[10px] tracking-wider" style={{ color: T.olive, borderColor: T.border }}>Itens (Bebidas)</span>
                       {Object.keys(vendaDetalhe.bebidas || {}).length === 0 && <span className="opacity-50 italic text-xs">Nenhuma bebida</span>}
                       {Object.entries(vendaDetalhe.bebidas || {}).map(([bid, q]) => (
                          <div key={bid} className="flex justify-between py-1 border-b border-dashed" style={{ borderColor: T.border+'80' }}>
                             <span>{q}x {insumos.find(i => i.id === bid)?.nome || 'Bebida excluída'}</span>
                          </div>
                       ))}
                    </div>
                    <div className="flex justify-between pt-4 mt-2 font-bold text-lg" style={{ color: T.brick }}>
                       <span>Total Pago <span className="text-xs font-normal px-2 py-1 rounded ml-2" style={{ background: T.paperDark }}>{vendaDetalhe.formaPgto}</span></span>
                       <span>{fmtBRL(vendaDetalhe.total)}</span>
                    </div>
                 </div>
             )}
          </Modal>
        </>
      )}
    </>
  );
}


/* ============================================================================
   9. FINANCEIRO — simulador de produção
============================================================================ */


function Financeiro({ pizzas, insumos, selecao, precos, vendas, finConfig, setFinConfig }) {
  const fc = finConfig;
  const updateFin = (patch) => setFinConfig({ ...fc, ...patch });

  const [aba, setAba] = useState("resumo");
  const [filtroDias, setFiltroDias] = useState("30");
  const [filtroProduto, setFiltroProduto] = useState("all");

  // Migration for dynamic costs
  useEffect(() => {
    if (!fc.fixosArr) {
      setFinConfig({
        ...fc,
        fixosArr: [
          { id: "energia", nome: "Energia", valor: fc.energia || 0 },
          { id: "agua", nome: "Água", valor: fc.agua || 0 },
          { id: "telefone", nome: "Telefone", valor: fc.telefone || 0 },
          { id: "contador", nome: "Contador", valor: fc.contador || 0 },
          { id: "mei", nome: "MEI", valor: fc.mei || 0 },
          { id: "alvara", nome: "Alvará", valor: fc.alvara || 0 },
          { id: "licencas", nome: "Licenças", valor: fc.licencas || 0 },
          { id: "aluguel", nome: "Aluguel", valor: fc.aluguel || 0 },
        ],
        operacionaisArr: [
          { id: "limpeza", nome: "Limpeza", valor: fc.limpeza || 0 },
          { id: "prodProducao", nome: "Produção", valor: fc.prodProducao || 0 },
          { id: "manutencao", nome: "Manutenção", valor: fc.manutencao || 0 },
          { id: "perdas", nome: "Perdas", valor: fc.perdas || 0 },
        ]
      });
    }
  }, [fc, setFinConfig]);

  const fixosArr = fc.fixosArr || [];
  const operacionaisArr = fc.operacionaisArr || [];

  const addCusto = (tipo) => {
    const nome = window.prompt("Nome do novo custo:");
    if (!nome) return;
    const valor = parseFloat(window.prompt("Valor (R$):") || 0);
    const novo = { id: Date.now().toString(), nome, valor };
    if (tipo === 'fixo') updateFin({ fixosArr: [...fixosArr, novo] });
    else updateFin({ operacionaisArr: [...operacionaisArr, novo] });
  };
  const removeCusto = (tipo, id) => {
    sysConfirm("Remover este custo?", () => {
      if (tipo === 'fixo') updateFin({ fixosArr: fixosArr.filter(x => x.id !== id) });
      else updateFin({ operacionaisArr: operacionaisArr.filter(x => x.id !== id) });
    });
  };
  const editCusto = (tipo, id, val) => {
    const v = parseFloat(val) || 0;
    if (tipo === 'fixo') updateFin({ fixosArr: fixosArr.map(x => x.id === id ? { ...x, valor: v } : x) });
    else updateFin({ operacionaisArr: operacionaisArr.map(x => x.id === id ? { ...x, valor: v } : x) });
  };

  const vendasFiltradas = useMemo(() => {
    let vf = [...vendas];
    if (filtroDias !== "all") {
      const limite = new Date();
      limite.setDate(limite.getDate() - parseInt(filtroDias));
      vf = vf.filter(v => new Date(v.data) >= limite);
    }
    if (filtroProduto !== "all") {
      vf = vf.filter(v => (v.pizzas && v.pizzas[filtroProduto]) || (v.bebidas && v.bebidas[filtroProduto]));
    }
    return vf;
  }, [vendas, filtroDias, filtroProduto]);

  const totais = useMemo(() => {
    let fat = 0, cmv = 0, qtd = 0;
    vendasFiltradas.forEach(v => {
      Object.entries(v.pizzas || {}).forEach(([id, q]) => {
        if (filtroProduto !== "all" && filtroProduto !== id) return;
        const p = pizzas.find(x => x.id === id);
        if (p) {
          fat += p.precoVenda * q;
          cmv += custoPizza(p, insumos, selecao, precos) * q;
          qtd += q;
        }
      });
      Object.entries(v.bebidas || {}).forEach(([id, q]) => {
        if (filtroProduto !== "all" && filtroProduto !== id) return;
        const b = insumos.find(x => x.id === id);
        if (b) {
          fat += (b.precoVenda || 0) * q;
          cmv += (precoDoInsumo(id, selecao, precos) || 0) * q;
          qtd += q;
        }
      });
    });
    return { fat, cmv, qtd };
  }, [vendasFiltradas, pizzas, insumos, selecao, precos, filtroProduto]);

  // Simulador parameters for PE calculation
  const diasUso = fc.funcSem * fc.funcMes;
  const fixos = fixosArr.reduce((a, b) => a + b.valor, 0);
  const operacionais = operacionaisArr.reduce((a, b) => a + b.valor, 0);
  
  // Removed usarVendasCMV state, now permanently using real sales

  const cmvMedio = useMemo(() => {
    if (vendasFiltradas.length > 0 && totais.fat > 0) {
      return totais.cmv / totais.fat;
    }
    return 0;
  }, [totais, vendasFiltradas]);

  const ticketMedio = useMemo(() => {
    if (vendasFiltradas.length > 0) return totais.fat / vendasFiltradas.length;
    return 0;
  }, [totais, vendasFiltradas]);

  const caixaCusto = precoDoInsumo("c-caixa-pizza", selecao, precos) || 2.5;
  const sacolaCusto = precoDoInsumo("c-sacola", selecao, precos) || 0.5;
  const variaveisFixasPorPizza = caixaCusto + (sacolaCusto / (fc.pzEntrega || 1)) + (fc.taxaEntrega / (fc.pzEntrega || 1));
  const taxaMaquininhaDec = fc.taxaMaquininha / 100;
  
  const fatMensalProj = ticketMedio * (fc.pzDia * diasUso);
  const gasFornoPre = fc.fornoInicial * fc.fornoTempoPre * fc.fornoDiasPre;
  const gasFornoConst = fc.fornoConstante * Math.max(0, (fc.fornoTempoProd - fc.fornoTempoPre)) * diasUso;
  const gasFogao = fc.fogaoConsumo * fc.fogaoTempoProd * fc.fogaoDiasUso;
  const gasCusto = Math.ceil((gasFornoPre + gasFornoConst + gasFogao) / 13 * 10) / 10 * fc.gasBotijaoPreco;

  const custosVariaveis = totais.qtd * variaveisFixasPorPizza + (totais.fat * taxaMaquininhaDec) + (gasCusto * (filtroDias === "all" ? 1 : parseInt(filtroDias)/30));
  const custosTotaisReais = totais.cmv + custosVariaveis + ((fixos + operacionais) * (filtroDias === "all" ? 1 : parseInt(filtroDias)/30));
  const lucroReal = totais.fat - custosTotaisReais;

  const breakdownData = [
    { name: "CMV", value: totais.cmv, fill: T.brick },
    { name: "Variáveis", value: custosVariaveis, fill: "#9C3A2E" },
    { name: "Fixos & Op.", value: ((fixos + operacionais) * (filtroDias === "all" ? 1 : parseInt(filtroDias)/30)), fill: T.gold },
    { name: "Lucro", value: Math.max(0, lucroReal), fill: T.olive }
  ];

  return (
    <>
      <SectionTitle kicker="Resultados e Projeções" title="Economia" subtitle="Acompanhe o financeiro e edite os parâmetros de custo" />
      
      <div className="flex gap-4 mb-8 border-b" style={{ borderColor: T.border }}>
        <button onClick={() => setAba('resumo')} className={`px-4 py-2 font-bold text-sm ${aba === 'resumo' ? 'border-b-2' : 'opacity-50'}`} style={{ borderColor: T.brick, color: aba === 'resumo' ? T.brick : T.ink }}>Resumo & KPIs</button>
        <button onClick={() => setAba('parametros')} className={`px-4 py-2 font-bold text-sm ${aba === 'parametros' ? 'border-b-2' : 'opacity-50'}`} style={{ borderColor: T.brick, color: aba === 'parametros' ? T.brick : T.ink }}>Parâmetros de Custo</button>
        <button onClick={() => setAba('balanco')} className={`px-4 py-2 font-bold text-sm ${aba === 'balanco' ? 'border-b-2' : 'opacity-50'}`} style={{ borderColor: T.brick, color: aba === 'balanco' ? T.brick : T.ink }}>Balanço (DRE)</button>
      </div>

      {aba === 'resumo' && (
        <>
          <div className="flex gap-4 mb-6">
            <select value={filtroDias} onChange={e => setFiltroDias(e.target.value)} className="px-3 py-1.5 border text-sm" style={{ borderColor: T.border }}>
              <option value="7">Últimos 7 dias</option>
              <option value="30">Últimos 30 dias</option>
              <option value="90">Últimos 90 dias</option>
              <option value="all">Todo o período</option>
            </select>
            <select value={filtroProduto} onChange={e => setFiltroProduto(e.target.value)} className="px-3 py-1.5 border text-sm" style={{ borderColor: T.border }}>
              <option value="all">Todos os produtos</option>
              {pizzas.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
              {insumos.filter(i => i.cat === "Bebidas").map(b => <option key={b.id} value={b.id}>{b.nome}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-4 gap-4 mb-8">
            <Stat label="Faturamento" value={fmtBRL(totais.fat)} sub={`${totais.qtd} itens vendidos`} accent={T.olive} />
            <Stat label="Lucro Líquido (Estimado)" value={fmtBRL(lucroReal)} sub={`Margem de ${fmtN(totais.fat > 0 ? (lucroReal/totais.fat)*100 : 0, 1)}%`} accent={lucroReal > 0 ? T.olive : T.brick} />
            <Stat label="Ticket Médio" value={fmtBRL(ticketMedio)} accent={T.gold} />
            <div className="relative border p-6" style={{ borderColor: T.border, background: T.paper }}>
              <div className="text-[10px] tracking-[0.25em] uppercase mb-3" style={{ color: T.inkSoft }}>CMV Médio</div>
              <div className="font-serif text-3xl leading-none mb-2" style={{ color: classificarCMV(cmvMedio * 100).cor, fontFamily: "'Fraunces', serif" }}>
                {fmtN(cmvMedio * 100, 1)}%
              </div>
              <CMVBadge pct={cmvMedio * 100} />
              <div className="absolute bottom-2 left-6 right-6">
                 <div className="text-[9px] text-center italic" style={{ color: T.inkSoft }}>
                   Baseado nas vendas reais do período
                 </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="font-serif text-xl mb-4" style={{ color: T.ink }}>Distribuição de Faturamento</h3>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height={250} minWidth={1} minHeight={1}>
                  <PieChart>
                    <Pie data={breakdownData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} label={({name, percent}) => `${name} (${(percent*100).toFixed(0)}%)`}>
                    </Pie>
                    <Tooltip formatter={(value) => fmtBRL(value)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card className="p-6 overflow-y-auto" style={{ maxHeight: '350px' }}>
              <h3 className="font-serif text-xl mb-4" style={{ color: T.ink }}>Resumo de Vendas ({vendasFiltradas.length})</h3>
              <div className="space-y-3">
                {vendasFiltradas.length === 0 ? <div className="text-sm italic opacity-50">Nenhuma venda no período.</div> :
                  vendasFiltradas.map(v => (
                    <div key={v.id} className="p-3 border rounded text-sm" style={{ borderColor: T.border }}>
                      <div className="flex justify-between font-bold">
                        <span>{dataLegivel(v.data)}</span>
                        <span style={{ color: T.olive }}>{fmtBRL(v.total || 0)}</span>
                      </div>
                      <div className="text-xs opacity-70 mt-1">
                        {Object.entries(v.pizzas || {}).map(([id, q]) => `${q}x ${pizzas.find(p=>p.id===id)?.nome || id}`).join(', ')}
                        {Object.entries(v.pizzas || {}).length > 0 && Object.entries(v.bebidas || {}).length > 0 && ' | '}
                        {Object.entries(v.bebidas || {}).map(([id, q]) => `${q}x ${insumos.find(i=>i.id===id)?.nome || id}`).join(', ')}
                      </div>
                    </div>
                  ))
                }
              </div>
            </Card>
          </div>
        </>
      )}

      {aba === 'parametros' && (
        <>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <Card className="p-6">
              <div className="text-[10px] tracking-[0.3em] uppercase mb-4" style={{ color: T.brick }}>Parâmetros de Produção Base</div>
              <div className="grid grid-cols-3 gap-3">
                <TextField label="Pedidos/dia" type="number" value={fc.pzDia} onChange={(v) => updateFin({pzDia: v})} />
                <TextField label="Dias/semana" type="number" value={fc.funcSem} onChange={(v) => updateFin({funcSem: v})} />
                <TextField label="Semanas/mês" type="number" value={fc.funcMes} onChange={(v) => updateFin({funcMes: v})} />
              </div>
            </Card>
            <Card className="p-6">
              <div className="text-[10px] tracking-[0.3em] uppercase mb-4" style={{ color: T.brick }}>Variáveis de Venda</div>
              <div className="grid grid-cols-3 gap-3">
                <TextField label="Taxa Entrega (R$)" type="number" value={fc.taxaEntrega} onChange={(v) => updateFin({taxaEntrega: v})} />
                <TextField label="Pizzas/Entrega" type="number" value={fc.pzEntrega} onChange={(v) => updateFin({pzEntrega: v})} />
                <TextField label="Taxa Máquina (%)" type="number" step="0.1" value={fc.taxaMaquininha} onChange={(v) => updateFin({taxaMaquininha: v})} />
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <Card className="p-6 flex flex-col">
              <div className="flex justify-between items-center mb-4">
                <div className="text-[10px] tracking-[0.3em] uppercase" style={{ color: T.goldDark }}>Custos Fixos (Mensal)</div>
                <button onClick={() => addCusto('fixo')} className="text-xs font-bold px-2 py-1 bg-white border rounded">Adicionar</button>
              </div>
              <div className="space-y-2">
                {fixosArr.map(f => (
                  <div key={f.id} className="flex items-center gap-2">
                    <div className="w-1/2 text-sm font-bold truncate">{f.nome}</div>
                    <input type="number" value={f.valor} onChange={e => editCusto('fixo', f.id, e.target.value)} className="w-24 px-2 py-1 border text-sm flex-1" />
                    <button onClick={() => removeCusto('fixo', f.id)} className="text-red-500 hover:bg-red-50 p-1 rounded"><Trash2 size={14}/></button>
                  </div>
                ))}
              </div>
            </Card>
            <Card className="p-6 flex flex-col">
              <div className="flex justify-between items-center mb-4">
                <div className="text-[10px] tracking-[0.3em] uppercase" style={{ color: T.goldDark }}>Custos Operacionais (Mensal)</div>
                <button onClick={() => addCusto('op')} className="text-xs font-bold px-2 py-1 bg-white border rounded">Adicionar</button>
              </div>
              <div className="space-y-2">
                {operacionaisArr.map(o => (
                  <div key={o.id} className="flex items-center gap-2">
                    <div className="w-1/2 text-sm font-bold truncate">{o.nome}</div>
                    <input type="number" value={o.valor} onChange={e => editCusto('op', o.id, e.target.value)} className="w-24 px-2 py-1 border text-sm flex-1" />
                    <button onClick={() => removeCusto('op', o.id)} className="text-red-500 hover:bg-red-50 p-1 rounded"><Trash2 size={14}/></button>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card className="p-6 flex flex-col justify-between">
            <div>
              <div className="text-[10px] tracking-[0.3em] uppercase mb-4" style={{ color: T.brick }}>Consumo de Gás (P13)</div>
              <div className="mb-2 text-[10px] uppercase tracking-wider font-semibold" style={{ color: T.inkSoft, borderBottom: `1px dashed ${T.border}`, paddingBottom: '4px' }}>Forno</div>
              <div className="grid grid-cols-4 gap-3 mb-4">
                <TextField label="Constante (kg/h)" type="number" step="0.01" value={fc.fornoConstante} onChange={(v) => updateFin({fornoConstante: v})} />
                <TextField label="Início (kg/h)" type="number" step="0.01" value={fc.fornoInicial} onChange={(v) => updateFin({fornoInicial: v})} />
                <TextField label="Dias Pré-aq." type="number" value={fc.fornoDiasPre} onChange={(v) => updateFin({fornoDiasPre: v})} />
                <TextField label="Horas Pré-aq." type="number" step="0.1" value={fc.fornoTempoPre} onChange={(v) => updateFin({fornoTempoPre: v})} />
                <TextField label="Horas Prod." type="number" step="0.1" value={fc.fornoTempoProd} onChange={(v) => updateFin({fornoTempoProd: v})} />
              </div>
              <div className="mb-2 text-[10px] uppercase tracking-wider font-semibold" style={{ color: T.inkSoft, borderBottom: `1px dashed ${T.border}`, paddingBottom: '4px' }}>Fogão & Custo</div>
              <div className="grid grid-cols-4 gap-3">
                <TextField label="Fogão (kg/h)" type="number" step="0.01" value={fc.fogaoConsumo} onChange={(v) => updateFin({fogaoConsumo: v})} />
                <TextField label="Horas/dia" type="number" step="0.1" value={fc.fogaoTempoProd} onChange={(v) => updateFin({fogaoTempoProd: v})} />
                <TextField label="Dias/mês" type="number" value={fc.fogaoDiasUso} onChange={(v) => updateFin({fogaoDiasUso: v})} />
                <TextField label="Custo P13" type="number" value={fc.gasBotijaoPreco} onChange={(v) => updateFin({gasBotijaoPreco: v})} />
              </div>
            </div>
          </Card>
        </>
      )}

      {aba === 'balanco' && (
        <BalancoComparativo 
          vendas={vendas} 
          pizzas={pizzas} 
          insumos={insumos} 
          selecao={selecao} 
          precos={precos} 
          fc={fc} 
          fixosArr={fixosArr} 
          operacionaisArr={operacionaisArr} 
        />
      )}
    </>
  );
}

function BalancoComparativo({ vendas, pizzas, insumos, selecao, precos, fc, fixosArr, operacionaisArr }) {
  const opcoesPeriodo = useMemo(() => {
    const hoje = new Date();
    hoje.setHours(23, 59, 59, 999);
    
    let minDate = new Date();
    if (vendas.length > 0) {
      vendas.forEach(v => {
        const d = new Date(v.data);
        if (d < minDate) minDate = d;
      });
    }

    const options = [
      { id: 'todo', label: 'Todo o Período (Desde o início)' },
      { id: 'ultimos_30', label: 'Últimos 30 dias' },
      { id: 'ultimos_7', label: 'Últimos 7 dias' }
    ];

    let currM = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    let minM = new Date(minDate.getFullYear(), minDate.getMonth(), 1);
    
    options.push({ group: '--- Meses Históricos ---', isGroup: true });
    while (currM >= minM) {
      const ano = currM.getFullYear();
      const mes = currM.getMonth();
      const nomeMes = currM.toLocaleString('pt-BR', { month: 'long' });
      const label = `${nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1)}/${ano}`;
      if (currM.getTime() === new Date(hoje.getFullYear(), hoje.getMonth(), 1).getTime()) {
        options.push({ id: `mes_${ano}_${mes}`, label: `Mês Atual (${label})` });
      } else {
        options.push({ id: `mes_${ano}_${mes}`, label });
      }
      currM.setMonth(currM.getMonth() - 1);
    }

    let currW = new Date(hoje);
    const day = currW.getDay();
    currW.setDate(currW.getDate() - day + (day === 0 ? -6 : 1)); // Monday as start
    currW.setHours(0, 0, 0, 0);

    let minW = new Date(minDate);
    const minDay = minW.getDay();
    minW.setDate(minW.getDate() - minDay + (minDay === 0 ? -6 : 1));
    minW.setHours(0, 0, 0, 0);

    options.push({ group: '--- Semanas Históricas ---', isGroup: true });
    let weekIndex = 0;
    while (currW >= minW) {
      const fimW = new Date(currW);
      fimW.setDate(fimW.getDate() + 6);
      const label = `${currW.getDate().toString().padStart(2,'0')}/${(currW.getMonth()+1).toString().padStart(2,'0')} a ${fimW.getDate().toString().padStart(2,'0')}/${(fimW.getMonth()+1).toString().padStart(2,'0')}`;
      if (weekIndex === 0) options.push({ id: `sem_${currW.getTime()}`, label: `Semana Atual (${label})` });
      else if (weekIndex === 1) options.push({ id: `sem_${currW.getTime()}`, label: `Semana Passada (${label})` });
      else options.push({ id: `sem_${currW.getTime()}`, label: `Semana (${label})` });
      
      currW.setDate(currW.getDate() - 7);
      weekIndex++;
    }

    return options;
  }, [vendas]);

  const defaultOp = opcoesPeriodo.find(o => !o.isGroup)?.id || 'todo';

  const [colunas, setColunas] = useState([
    { id: 1, periodo: opcoesPeriodo.find(o => o.id?.startsWith('mes_'))?.id || defaultOp }
  ]);

  const addColuna = () => {
    setColunas([...colunas, { id: Date.now(), periodo: opcoesPeriodo.find(o => o.id?.startsWith('sem_'))?.id || defaultOp }]);
  };
  const removerColuna = (id) => {
    setColunas(colunas.filter(c => c.id !== id));
  };
  const updateColuna = (id, periodo) => {
    setColunas(colunas.map(c => c.id === id ? { ...c, periodo } : c));
  };

  const calcularColuna = (periodoFiltro) => {
    let inicio = new Date();
    inicio.setHours(0, 0, 0, 0);
    let fim = new Date();
    fim.setHours(23, 59, 59, 999);
    let diasPeriodo = 30;

    if (periodoFiltro === 'todo') {
      inicio = new Date(2000, 0, 1);
      if (vendas.length > 0) {
        let minD = new Date(vendas[0].data);
        vendas.forEach(v => {
          const d = new Date(v.data);
          if (d < minD) minD = d;
        });
        diasPeriodo = Math.max(1, (fim - minD) / (1000 * 60 * 60 * 24));
      }
    } else if (periodoFiltro === 'ultimos_30') {
      inicio.setDate(inicio.getDate() - 30);
      diasPeriodo = 30;
    } else if (periodoFiltro === 'ultimos_7') {
      inicio.setDate(inicio.getDate() - 7);
      diasPeriodo = 7;
    } else if (periodoFiltro.startsWith('mes_')) {
      const [, ano, mes] = periodoFiltro.split('_');
      inicio = new Date(parseInt(ano), parseInt(mes), 1);
      fim = new Date(parseInt(ano), parseInt(mes) + 1, 0, 23, 59, 59, 999);
      diasPeriodo = fim.getDate();
    } else if (periodoFiltro.startsWith('sem_')) {
      const ts = parseInt(periodoFiltro.split('_')[1]);
      inicio = new Date(ts);
      fim = new Date(ts);
      fim.setDate(fim.getDate() + 6);
      fim.setHours(23, 59, 59, 999);
      diasPeriodo = 7;
    }

    const proration = diasPeriodo / 30;
    
    // filter
    const vs = vendas.filter(v => {
      const d = new Date(v.data);
      return d >= inicio && d <= fim;
    });

    let fatVendas = 0;
    let taxaEntrega = 0;
    let cmvCategorias = {
      'Base (massa e estrutura)': 0,
      'Molhos e bases': 0,
      'Queijos e laticínios': 0,
      'Carnes e proteínas': 0,
      'Legumes e complementos': 0,
      'Bebidas': 0,
      'Outros': 0
    };
    
    let totaisQtd = 0;
    let totaisFat = 0;

    vs.forEach(v => {
      totaisFat += (v.total || 0);
      
      // Calculate taxa entrega based on config? 
      // If we don't have taxa in venda, we estimate from taxaEntrega param.
      // But let's just use what was in the previous calculation:
      
      Object.entries(v.pizzas || {}).forEach(([id, q]) => {
        const p = pizzas.find(x => x.id === id);
        if (p) {
          fatVendas += p.precoVenda * q;
          totaisQtd += q;
          
          p.ingredientes.forEach(ing => {
            const insumo = insumos.find(i => i.id === (ing.insumoId || ing.id));
            if(insumo) {
               const cost = (insumo.precoMedio || precoDoInsumo(insumo.id, selecao, precos) || 0) * ing.qtd * q;
               
               let catStr = 'Outros';
               const catL = (insumo.categoria || insumo.cat || '').toLowerCase();
               if (catL.includes('massa') || catL.includes('estrutura')) catStr = 'Base (massa e estrutura)';
               else if (catL.includes('molho') || catL.includes('base')) catStr = 'Molhos e bases';
               else if (catL.includes('queijo') || catL.includes('latic')) catStr = 'Queijos e laticínios';
               else if (catL.includes('carne') || catL.includes('prote')) catStr = 'Carnes e proteínas';
               else if (catL.includes('legum') || catL.includes('vegeta')) catStr = 'Legumes e complementos';
               
               cmvCategorias[catStr] = (cmvCategorias[catStr] || 0) + cost;
            }
          });
        }
      });
      Object.entries(v.bebidas || {}).forEach(([id, q]) => {
        const b = insumos.find(x => x.id === id);
        if (b) {
          fatVendas += (b.precoVenda || 0) * q;
          totaisQtd += q;
          const cost = (precoDoInsumo(id, selecao, precos) || 0) * q;
          cmvCategorias['Bebidas'] = (cmvCategorias['Bebidas'] || 0) + cost;
        }
      });
    });

    const caixaCusto = precoDoInsumo("c-caixa-pizza", selecao, precos) || 2.5;
    const sacolaCusto = precoDoInsumo("c-sacola", selecao, precos) || 0.5;
    const taxaMaquininha = totaisFat * (fc.taxaMaquininha / 100);
    const entregadorVar = totaisQtd * (fc.taxaEntrega / (fc.pzEntrega || 1));
    const consumiveisVenda = totaisQtd * (caixaCusto + (sacolaCusto / (fc.pzEntrega || 1)));
    
    // Gas
    const diasUso = fc.funcSem * fc.funcMes;
    const gasFornoPre = fc.fornoInicial * fc.fornoTempoPre * fc.fornoDiasPre;
    const gasFornoConst = fc.fornoConstante * Math.max(0, (fc.fornoTempoProd - fc.fornoTempoPre)) * diasUso;
    const gasFogao = fc.fogaoConsumo * fc.fogaoTempoProd * fc.fogaoDiasUso;
    const gasCustoMes = Math.ceil((gasFornoPre + gasFornoConst + gasFogao) / 13 * 10) / 10 * fc.gasBotijaoPreco;
    const consumiveisOp = gasCustoMes * proration;

    const perdas = (operacionaisArr.find(o => o.nome.toLowerCase().includes('perda'))?.valor || 0) * proration;
    const aquisicoes = 0; // Not tracked dynamically

    const gastosFixosList = fixosArr.map(f => ({ nome: f.nome, valor: f.valor * proration }));
    const sumFixos = gastosFixosList.reduce((acc, curr) => acc + curr.valor, 0);

    const sumVar = Object.values(cmvCategorias).reduce((a,b)=>a+b, 0) + taxaMaquininha + entregadorVar + consumiveisVenda + consumiveisOp + perdas + aquisicoes;
    const sumTotais = sumVar + sumFixos;
    const lucro = totaisFat - sumTotais;

    return {
      faturamento: { vendas: fatVendas, taxaEntrega: 0, total: totaisFat }, // Simplified: since fatVendas might not include manual adjustments, we just use totaisFat and show fatVendas
      variaveis: {
        cmvCategorias,
        consumiveisOp,
        consumiveisVenda,
        taxaMaquininha,
        entregador: entregadorVar,
        perdas,
        aquisicoes,
        total: sumVar
      },
      fixos: {
        list: gastosFixosList,
        total: sumFixos
      },
      sumTotais,
      lucro
    };
  };

  const colData = colunas.map(c => ({ id: c.id, periodo: c.periodo, data: calcularColuna(c.periodo) }));

  const cellStyle = "px-4 py-2 text-right border-l border-black/10";
  const headerStyle = "px-4 py-2 text-left font-bold border-l border-black/10";
  const rowStyle = "even:bg-black/[0.03] hover:bg-black/[0.06] transition-colors border-b border-black/10";

  return (
    <Card className="p-6 overflow-x-auto shadow-sm">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="font-serif text-xl" style={{ color: T.ink }}>Balanço (DRE Comparativo)</h3>
          <p className="text-sm opacity-70">Compare diferentes períodos lado a lado de forma clara e objetiva.</p>
        </div>
        <Btn onClick={addColuna} icon={Plus} variant="primary">Adicionar Coluna</Btn>
      </div>

      <div className="border border-black/20 rounded overflow-x-auto">
        <table className="text-sm whitespace-nowrap border-collapse">
          <thead>
            <tr style={{ background: T.paperDark }}>
              <th className="px-4 py-3 text-left font-bold text-xs uppercase tracking-wider" style={{ color: T.inkSoft }}>Métrica / Item</th>
              {colData.map(c => (
                <th key={c.id} className="px-4 py-3 text-right border-l border-black/10 w-[300px] min-w-[300px]">
                  <div className="flex items-center justify-end gap-2">
                    <select 
                      value={c.periodo} 
                      onChange={e => updateColuna(c.id, e.target.value)}
                      className="p-1.5 border rounded text-xs font-bold w-full"
                      style={{ background: T.paper, borderColor: T.border }}
                    >
                      {opcoesPeriodo.map(opt => (
                        opt.isGroup 
                          ? <optgroup key={opt.group} label={opt.group} />
                          : <option key={opt.id} value={opt.id}>{opt.label}</option>
                      ))}
                    </select>
                    {colunas.length > 1 && (
                      <button onClick={() => removerColuna(c.id)} className="text-red-500 hover:bg-red-100 p-1.5 rounded transition-colors flex-shrink-0"><Trash2 size={14}/></button>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* Faturamento */}
            <tr className="font-bold border-b-2" style={{ color: T.brick, background: T.brick + '15', borderColor: T.brick + '40' }}>
              <td className="px-4 py-3 text-left font-bold">Faturamento Total</td>
              {colData.map(c => <td key={c.id} className={cellStyle}>{fmtBRL(c.data.faturamento.total)}</td>)}
            </tr>
            <tr className={rowStyle}>
              <td className="px-4 py-2 pl-8 opacity-80">Vendas (Pizzas e Bebidas)</td>
              {colData.map(c => <td key={c.id} className={cellStyle}>{fmtBRL(c.data.faturamento.vendas)}</td>)}
            </tr>

            {/* Gastos Variáveis */}
            <tr className="font-bold border-b-2 border-t-4" style={{ color: T.oliveDark, background: T.olive + '15', borderColor: T.olive + '40' }}>
              <td className="px-4 py-3 text-left font-bold">Gastos variáveis (Total)</td>
              {colData.map(c => <td key={c.id} className={cellStyle}>{fmtBRL(c.data.variaveis.total)}</td>)}
            </tr>
            {Object.keys(colData[0]?.data.variaveis.cmvCategorias || {}).map(cat => {
              const hasAny = colData.some(c => c.data.variaveis.cmvCategorias[cat] > 0);
              if (!hasAny) return null;
              return (
                <tr key={cat} className={rowStyle}>
                  <td className="px-4 py-2 pl-8 opacity-80">{cat}</td>
                  {colData.map(c => <td key={c.id} className={cellStyle}>{fmtBRL(c.data.variaveis.cmvCategorias[cat])}</td>)}
                </tr>
              );
            })}
            <tr className={rowStyle}>
              <td className="px-4 py-2 pl-8 opacity-80">Consumíveis operacionais (Gás)</td>
              {colData.map(c => <td key={c.id} className={cellStyle}>{fmtBRL(c.data.variaveis.consumiveisOp)}</td>)}
            </tr>
            <tr className={rowStyle}>
              <td className="px-4 py-2 pl-8 opacity-80">Consumíveis de vendas (Embalagens)</td>
              {colData.map(c => <td key={c.id} className={cellStyle}>{fmtBRL(c.data.variaveis.consumiveisVenda)}</td>)}
            </tr>
            <tr className={rowStyle}>
              <td className="px-4 py-2 pl-8 opacity-80">Taxa maquininha</td>
              {colData.map(c => <td key={c.id} className={cellStyle}>{fmtBRL(c.data.variaveis.taxaMaquininha)}</td>)}
            </tr>
            <tr className={rowStyle}>
              <td className="px-4 py-2 pl-8 opacity-80">Entregador (Variável)</td>
              {colData.map(c => <td key={c.id} className={cellStyle}>{fmtBRL(c.data.variaveis.entregador)}</td>)}
            </tr>
            <tr className={rowStyle}>
              <td className="px-4 py-2 pl-8 opacity-80">Perdas</td>
              {colData.map(c => <td key={c.id} className={cellStyle}>{fmtBRL(c.data.variaveis.perdas)}</td>)}
            </tr>

            {/* Gastos Fixos */}
            <tr className="font-bold border-b-2 border-t-4" style={{ color: T.goldDark, background: T.gold + '15', borderColor: T.gold + '40' }}>
              <td className="px-4 py-3 text-left font-bold">Gastos fixos (Rateado)</td>
              {colData.map(c => <td key={c.id} className={cellStyle}>{fmtBRL(c.data.fixos.total)}</td>)}
            </tr>
            {(colData[0]?.data.fixos.list || []).map((f, i) => (
              <tr key={i} className={rowStyle}>
                <td className="px-4 py-2 pl-8 opacity-80">{f.nome}</td>
                {colData.map(c => <td key={c.id} className={cellStyle}>{fmtBRL(c.data.fixos.list[i].valor)}</td>)}
              </tr>
            ))}

            {/* Totais */}
            <tr className="font-bold border-t-4 border-b-2" style={{ borderColor: T.ink, background: T.paperDark }}>
              <td className="px-4 py-3 text-left font-bold">Gastos Totais (Variáveis + Fixos)</td>
              {colData.map(c => <td key={c.id} className={cellStyle}>{fmtBRL(c.data.sumTotais)}</td>)}
            </tr>
            
            <tr className="font-bold text-lg" style={{ background: T.olive + '20' }}>
              <td className="px-4 py-6 text-left border-b border-black/20" style={{ color: T.oliveDark }}>Lucro Líquido</td>
              {colData.map(c => (
                <td key={c.id} className="px-4 py-6 text-right border-b border-l border-black/20" style={{ color: c.data.lucro >= 0 ? T.olive : T.brick }}>
                  {fmtBRL(c.data.lucro)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function GestaoCardapio({ pizzas, setPizzas, insumos, setInsumos, selecao, precos, estoque, publicarCardapio }) {
  const bebidas = useMemo(() => insumos.filter(i => i.cat === "Bebidas" || i.categoria === "Bebidas"), [insumos]);

  const togglePizza = (p) => {
    setPizzas(pizzas.map(x => x.id === p.id ? { ...x, ativoNoCardapio: x.ativoNoCardapio === false ? true : false } : x));
  };
  const changePrecoPizza = (p, preco) => {
    setPizzas(pizzas.map(x => x.id === p.id ? { ...x, precoVenda: preco } : x));
  };
  const changeFotoPizza = (p, url) => {
    setPizzas(pizzas.map(x => x.id === p.id ? { ...x, fotoUrl: url } : x));
  };

  const toggleBebida = (b) => {
    setInsumos(insumos.map(x => x.id === b.id ? { ...x, ativoNoCardapio: x.ativoNoCardapio === false ? true : false } : x));
  };
  const changePrecoBebida = (b, preco) => {
    setInsumos(insumos.map(x => x.id === b.id ? { ...x, precoVenda: preco } : x));
  };
  const changeFotoBebida = (b, url) => {
    setInsumos(insumos.map(x => x.id === b.id ? { ...x, fotoUrl: url } : x));
  };

  return (
    <>
      <div className="flex items-start justify-between mb-2">
        <SectionTitle kicker="Gestão do App do Cliente" title="Menu Digitale" subtitle="Edite em rascunho. O cliente só vê as alterações após Publicar." />
        <button onClick={publicarCardapio} className="px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white font-bold rounded-lg text-xs shadow flex items-center gap-2 transition-colors uppercase tracking-widest mt-6">
          <UploadCloud size={16} /> Publicar Cardápio
        </button>
      </div>
      
      <h3 className="text-lg font-serif mb-4 mt-8" style={{ color: T.brick }}>🍕 Pizzas</h3>
      <div className="grid grid-cols-2 gap-4 mb-8">
        {pizzas.map(p => {
          const hasEstoque = p.ingredientes.every(ing => (estoque[ing.insumoId || ing.id] || 0) > 0);
          const warn = !hasEstoque;
          const ativo = p.ativoNoCardapio !== false;
          return (
            <Card key={p.id} className="p-4 flex flex-col gap-3 transition-all" style={{ opacity: ativo ? 1 : 0.6 }}>
               <div className="flex items-center gap-4">
                 {p.fotoUrl ? (
                    <img src={p.fotoUrl} alt={p.nome} className="w-12 h-12 object-cover rounded shadow-sm" />
                 ) : (
                    <div className="w-12 h-12 rounded bg-black/5 flex items-center justify-center">
                      <ImageIcon size={18} className="opacity-30" />
                    </div>
                 )}
                 <div className="flex-1">
                   <div className="font-bold text-sm flex items-center gap-2">
                     {p.nome}
                     {warn && <AlertCircle size={14} className="text-amber-600" title="Verifique o estoque dos ingredientes" />}
                   </div>
                 </div>
                 <div className="flex items-center gap-3">
                   <div className="flex items-center gap-1">
                      <span className="text-[10px]" style={{ color: T.inkSoft }}>R$</span>
                      <input type="number" step="0.5" value={p.precoVenda || 0} onChange={e => changePrecoPizza(p, parseFloat(e.target.value) || 0)} className="w-16 px-2 py-1 border text-right text-sm" style={{ borderColor: T.border, fontFamily: "'Fraunces', serif" }} />
                   </div>
                   <button onClick={() => togglePizza(p)} className="px-3 py-1 text-xs rounded-full font-bold transition-colors" style={{ background: ativo ? T.olive : T.smoke, color: ativo ? T.paper : T.ink }}>
                     {ativo ? 'Visível' : 'Oculto'}
                   </button>
                 </div>
               </div>
               <ImageUploader fotoUrl={p.fotoUrl} onUpload={(url) => changeFotoPizza(p, url)} />
            </Card>
          );
        })}
      </div>

      <h3 className="text-lg font-serif mb-4" style={{ color: T.brick }}>🥤 Bebidas</h3>
      <div className="grid grid-cols-2 gap-4">
        {bebidas.map(b => {
          const hasEstoque = (estoque[b.id] || 0) > 0;
          const warn = !hasEstoque;
          const ativo = b.ativoNoCardapio !== false;
          const custo = precoDoInsumo(b.id, selecao, precos) || 0;
          const precoReal = b.precoVenda || (custo * 2);
          return (
            <Card key={b.id} className="p-4 flex flex-col gap-3 transition-all" style={{ opacity: ativo ? 1 : 0.6 }}>
               <div className="flex items-center gap-4">
                 {b.fotoUrl ? (
                    <img src={b.fotoUrl} alt={b.nome} className="w-12 h-12 object-cover rounded shadow-sm" />
                 ) : (
                    <div className="w-12 h-12 rounded bg-black/5 flex items-center justify-center">
                      <ImageIcon size={18} className="opacity-30" />
                    </div>
                 )}
                 <div className="flex-1">
                   <div className="font-bold text-sm flex items-center gap-2">
                     {b.nome}
                     {warn && <AlertCircle size={14} className="text-amber-600" title="Bebida sem estoque" />}
                   </div>
                   <div className="text-[10px]" style={{ color: T.inkSoft }}>Custo: {fmtBRL(custo)}</div>
                 </div>
                 <div className="flex items-center gap-3">
                   <div className="flex items-center gap-1">
                      <span className="text-[10px]" style={{ color: T.inkSoft }}>R$</span>
                      <input type="number" step="0.5" value={precoReal} onChange={e => changePrecoBebida(b, parseFloat(e.target.value) || 0)} className="w-16 px-2 py-1 border text-right text-sm" style={{ borderColor: T.border, fontFamily: "'Fraunces', serif" }} />
                   </div>
                   <button onClick={() => toggleBebida(b)} className="px-3 py-1 text-xs rounded-full font-bold transition-colors" style={{ background: ativo ? T.olive : T.smoke, color: ativo ? T.paper : T.ink }}>
                     {ativo ? 'Visível' : 'Oculto'}
                   </button>
                 </div>
               </div>
               <ImageUploader fotoUrl={b.fotoUrl} onUpload={(url) => changeFotoBebida(b, url)} />
            </Card>
          );
        })}
      </div>
    </>
  );
}

function Preparos({ insumos, estoque, setEstoque, pizzas }) {
  const receitasMae = useMemo(() => insumos.filter(i => i.isReceita), [insumos]);
  const [registro, setRegistro] = useState({});
  const [modoPizzas, setModoPizzas] = useState(false);

  const avgPorPizza = useMemo(() => {
    const avgs = {};
    receitasMae.forEach(rm => {
      let totalQtd = 0;
      let count = 0;
      pizzas.forEach(p => {
        const ing = p.ingredientes.find(i => (i.insumoId || i.id) === rm.id);
        if (ing) {
          totalQtd += ing.qtd;
          count++;
        }
      });
      avgs[rm.id] = count > 0 ? (totalQtd / count) : 0;
    });
    return avgs;
  }, [receitasMae, pizzas]);

  const efetivarPreparo = (rm) => {
    const qtdStr = registro[rm.id];
    if (!qtdStr) return;
    const inputVal = parseFloat(qtdStr);
    if (inputVal <= 0) return;

    let qtdNum = inputVal;
    if (modoPizzas) {
      const avg = avgPorPizza[rm.id] || 0;
      if (avg === 0) return sysAlert(`Essa receita não está sendo usada em nenhuma pizza.`);
      qtdNum = round2(inputVal * avg);
    }

    sysConfirm(`Registrar preparo de ${fmtN(qtdNum, 3)} ${rm.u} de "${rm.nome}"?`, () => {
      const novoEstoque = { ...estoque };
      const multiplicador = qtdNum / (rm.receita.rendimento || 1);

      rm.receita.ingredientes.forEach(ing => {
        const id = ing.insumoId || ing.id;
        const totalUso = ing.qtd * multiplicador;
        novoEstoque[id] = Math.max(0, (novoEstoque[id] || 0) - totalUso);
      });

      novoEstoque[rm.id] = (novoEstoque[rm.id] || 0) + qtdNum;
      setEstoque(novoEstoque);
      setRegistro(prev => ({ ...prev, [rm.id]: "" }));
    });
  };

  return (
    <>
      <SectionTitle kicker="Operação" title="Mise en Place" subtitle="Registre a produção diária" />
      
      <div className="flex items-center gap-3 mb-6 p-4 rounded bg-white border">
        <div className="text-sm font-bold">Modo de Inserção:</div>
        <button onClick={() => setModoPizzas(false)} className="px-3 py-1 text-xs rounded-full font-bold transition-colors" style={{ background: !modoPizzas ? T.brick : T.smoke, color: !modoPizzas ? T.paper : T.ink }}>Por Peso/Medida (ex: Kg)</button>
        <button onClick={() => setModoPizzas(true)} className="px-3 py-1 text-xs rounded-full font-bold transition-colors" style={{ background: modoPizzas ? T.brick : T.smoke, color: modoPizzas ? T.paper : T.ink }}>Por Rendimento (ex: 10 Pizzas)</button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {receitasMae.map(rm => (
          <Card key={rm.id} className="p-4 flex flex-col justify-between">
            <div>
               <div className="font-bold">{rm.nome}</div>
               <div className="text-xs mb-4 mt-1" style={{ color: T.inkSoft }}>
                 {modoPizzas ? `Média usada por pizza: ${fmtN(avgPorPizza[rm.id] || 0, 3)} ${rm.u}` : `Rendimento base: ${rm.receita.rendimento} ${rm.u}`}
               </div>
               <div className="text-xs" style={{ color: T.inkSoft }}>
                 Estoque atual: <strong style={{ color: T.brick }}>{fmtN(estoque[rm.id] || 0, 2)} {rm.u}</strong>
               </div>
            </div>
            <div className="flex items-center gap-2 mt-4 pt-4 border-t" style={{ borderColor: T.border }}>
               <input type="number" step="0.1" min="0" placeholder={modoPizzas ? `Nº de Pizzas` : `Qtd em ${rm.u}`} 
                      className="w-32 px-2 py-1 border text-sm"
                      value={registro[rm.id] || ""} onChange={e => setRegistro({...registro, [rm.id]: e.target.value})} />
               <Btn onClick={() => efetivarPreparo(rm)} variant="primary" size="sm" icon={Plus}>Produzir</Btn>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}

function GestaoFrete({ frete, setFrete }) {
  const [localCidade, setLocalCidade] = useState(frete.cidade || '');
  const [localTaxa, setLocalTaxa] = useState(frete.valorTaxaFixa || 0);

  useEffect(() => {
    setLocalCidade(frete.cidade || '');
    setLocalTaxa(frete.valorTaxaFixa || 0);
  }, [frete.cidade, frete.valorTaxaFixa]);

  const saveCidade = () => setFrete(prev => ({ ...prev, cidade: localCidade }));
  const saveTaxa = () => setFrete(prev => ({ ...prev, valorTaxaFixa: parseFloat(localTaxa) || 0 }));
  
  const addBairro = () => {
    setFrete(prev => ({ ...prev, bairros: [...(prev.bairros || []), { id: Date.now(), nome: '', taxa: 0 }] }));
  };
  
  const removeBairro = (id) => {
    setFrete(prev => ({ ...prev, bairros: prev.bairros.filter(b => b.id !== id) }));
  };
  
  const updateBairro = (id, field, value) => {
    setFrete(prev => ({ ...prev, bairros: prev.bairros.map(b => b.id === id ? { ...b, [field]: value } : b) }));
  };
  
  return (
    <>
      <SectionTitle kicker="Logística" title="Área de Entrega" subtitle="Configure sua cidade e as taxas por bairro ou taxa fixa" />
      <Card className="p-6 mb-8 max-w-2xl">
        <h3 className="font-bold text-lg mb-4" style={{ color: T.ink }}>📍 Cidade de Atuação</h3>
        <p className="text-sm opacity-70 mb-4">Apenas clientes desta cidade conseguirão fazer pedidos. A busca por CEP irá auto-preencher os dados e barrar outras cidades.</p>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-bold opacity-80">Nome da Cidade (ex: São Paulo)</label>
          <input 
             type="text" 
             value={localCidade} 
             onChange={e => setLocalCidade(e.target.value)}
             onBlur={saveCidade}
             className="w-full p-3 border rounded bg-gray-50 text-lg" 
             placeholder="Digite sua cidade"
          />
        </div>
      </Card>
      
      <Card className="p-6 max-w-2xl mb-24">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="font-bold text-lg" style={{ color: T.ink }}>🛵 Modelo de Entrega</h3>
            <p className="text-sm opacity-70">Escolha cobrar uma taxa fixa para toda a cidade, ou taxas variáveis por bairro.</p>
          </div>
        </div>

        <div className="flex items-center gap-3 mb-6 p-4 border rounded bg-gray-50">
          <input 
            type="checkbox" 
            checked={frete.taxaFixa || false}
            onChange={e => setFrete(prev => ({ ...prev, taxaFixa: e.target.checked }))}
            className="w-5 h-5"
          />
          <span className="font-bold">Usar Taxa Fixa para toda a cidade</span>
          
          {frete.taxaFixa && (
             <div className="ml-auto flex items-center gap-2">
               <span className="font-bold text-sm">R$</span>
               <input 
                 type="number" 
                 step="0.5" 
                 value={localTaxa} 
                 onChange={e => setLocalTaxa(e.target.value)}
                 onBlur={saveTaxa}
                 className="w-24 p-2 border rounded text-right font-bold" 
                 style={{ color: T.brick }}
               />
             </div>
          )}
        </div>
        
        {!frete.taxaFixa && (
          <>
            <div className="flex justify-between items-center mt-8 mb-4">
              <h4 className="font-bold text-md opacity-80">Taxas por Bairro</h4>
              <button onClick={addBairro} className="flex items-center gap-2 px-4 py-2 rounded font-bold text-sm text-white transition-transform active:scale-95" style={{ background: T.olive }}>
                <Plus size={16} /> Adicionar Bairro
              </button>
            </div>
            <div className="flex flex-col gap-3">
              {(frete.bairros || []).map(b => (
                <div key={b.id} className="flex items-center gap-3 p-3 border rounded bg-gray-50" style={{ borderColor: T.border }}>
                  <input type="text" value={b.nome} onChange={e => updateBairro(b.id, 'nome', e.target.value)} className="flex-1 px-3 py-2 border rounded font-bold text-sm" placeholder="Nome do Bairro (ex: Centro)" />
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold opacity-50">R$</span>
                    <input type="number" step="0.5" value={b.taxa} onChange={e => updateBairro(b.id, 'taxa', parseFloat(e.target.value) || 0)} className="w-24 px-3 py-2 border rounded text-right font-bold" style={{ color: T.brick }} placeholder="0.00" />
                  </div>
                  <button onClick={() => removeBairro(b.id)} className="p-2 text-red-500 hover:bg-red-50 rounded transition-colors">
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
              {(!frete.bairros || frete.bairros.length === 0) && (
                 <div className="text-center p-8 opacity-50 border border-dashed rounded font-bold">Nenhum bairro cadastrado. A taxa de entrega será combinada pelo WhatsApp.</div>
              )}
            </div>
          </>
        )}
      </Card>
    </>
  );
}

/* ==+
   APP SHELL — sidebar + roteamento + persistência
============================================================================ */

const MODULES = [
  { cat: "Administração" },
  { id: "dashboard", label: "Painel", italian: "Cruscotto", icon: LayoutDashboard },
  { id: "analise", label: "Análise de Preço", italian: "Posizionamento", icon: BarChart3 },
  { id: "financeiro", label: "Financeiro", italian: "Economia", icon: Calculator },
  { id: "configuracoes", label: "Configurações", italian: "Impostazioni", icon: Settings },
  
  { cat: "Atendimento" },
  { id: "cardapio", label: "Cardápio", italian: "Menu Digitale", icon: Smartphone },
  { id: "vendas", label: "Vendas", italian: "Vendite", icon: Receipt },
  
  { cat: "Operação & Estoque" },
  { id: "preparos", label: "Preparos", italian: "Mise en Place", icon: Flame },
  { id: "estoque", label: "Estoque", italian: "Magazzino", icon: Boxes },
  { id: "compras", label: "Compras", italian: "Lista", icon: ShoppingCart },
  
  { cat: "Cadastros" },
  { id: "receitas", label: "Receitas", italian: "Ricettario", icon: ChefHat },
  { id: "insumos", label: "Insumos", italian: "Dispensa", icon: Package },
  { id: "fornecedores", label: "Fornecedores", italian: "Fornitori", icon: Store },
];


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

function App() {
  const [mod, setMod] = useState("dashboard");

  const estadoInicial = useMemo(() => construirEstadoInicial(), []);

  const [pizzas, setPizzas] = usePersistedState("bellacasa:pizzas", PIZZAS_INICIAIS);
  const [insumos, setInsumos] = usePersistedState("bellacasa:insumos", estadoInicial.insumos);
  const [precos, setPrecos] = usePersistedState("bellacasa:precos", estadoInicial.precos);
  const [selecao, setSelecao] = usePersistedState("bellacasa:selecao", estadoInicial.selecao);
  const [fornecedores, setFornecedores] = usePersistedState("bellacasa:fornecedores", FORNECEDORES_INICIAIS);
  const [concorrentes, setConcorrentes] = usePersistedState("bellacasa:concorrentes", CONCORRENTES_INICIAIS);
  const [estoque, setEstoque] = usePersistedState("bellacasa:estoque", {});
  const [vendas, setVendas] = useState([]);
  
  useEffect(() => {
    let cancelled = false;
    const fetchVendas = async () => {
      const { data } = await supabase.from('vendas').select('*').order('data', { ascending: true });
      if (!cancelled && data) {
         setVendas(data.map(v => ({ ...v, formaPgto: v.forma_pgto, baixaEstoque: v.baixa_estoque })));
      }
    };
    fetchVendas();

    const channel = supabase.channel('vendas_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'vendas' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setVendas(prev => {
             if (prev.some(p => p.id === payload.new.id)) return prev;
             const v = payload.new;
             return [...prev, { ...v, formaPgto: v.forma_pgto, baixaEstoque: v.baixa_estoque }].sort((a,b) => new Date(a.data) - new Date(b.data));
          });
        } else if (payload.eventType === 'DELETE') {
          setVendas(prev => prev.filter(p => p.id !== payload.old.id));
        }
      })
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, []);

  const [historicoListas, setHistoricoListas] = usePersistedState("bellacasa:historico", []);
  const [qtdSemanal, setQtdSemanal] = usePersistedState("bellacasa:qtd-semanal", QTD_SEMANAL_DEFAULT);
  const [qtdBebidas, setQtdBebidas] = usePersistedState("bellacasa:qtd-bebidas", QTD_BEBIDAS_DEFAULT);
  const [finConfig, setFinConfig] = usePersistedState("bellacasa:financeiro", CONFIG_FINANCEIRO_DEFAULT);
  const [frete, setFrete] = usePersistedState("bellacasa:frete", { cidade: '', bairros: [], taxaFixa: false, valorTaxaFixa: 0 });

  const irPara = (id) => setMod(id);

  const preencherDemo = () => {
    sysConfirm("Isso vai apagar suas vendas atuais e preencher o sistema com dados reais do seu modelo (multiplicados para gerar histórico). Deseja continuar?", () => {
      const demoVendas = [];
      const hoje = new Date();
      
      // Duplicate the base orders to fill ~60 days of history with realistic volume (10/day)
      for (let i = 0; i < 600; i++) {
        const baseOrder = demoVendasData[i % demoVendasData.length];
        const d = new Date(hoje);
        d.setDate(d.getDate() - Math.floor(Math.random() * 60));
        
        demoVendas.push({
           ...baseOrder,
           id: Date.now().toString() + i,
           data: d.toISOString().split('T')[0]
        });
      }
      
      demoVendas.sort((a,b) => new Date(a.data) - new Date(b.data));
      setVendas(demoVendas);
      const dbVendas = demoVendas.map(v => ({
         id: v.id, data: v.data, cliente: v.cliente || 'Balcão', telefone: v.telefone || '',
         pizzas: v.pizzas || {}, bebidas: v.bebidas || {}, total: v.total,
         forma_pgto: v.formaPgto, baixa_estoque: v.baixaEstoque || {}
      }));
      supabase.from('vendas').delete().neq('id', '0').then(() => {
         for (let j = 0; j < dbVendas.length; j += 100) {
             supabase.from('vendas').insert(dbVendas.slice(j, j+100)).then(()=>{});
         }
      });
      
      const novoEstoque = { ...estoque };
      insumos.forEach(i => {
        if (!novoEstoque[i.id]) {
          if (i.categoria === 'Consumíveis de vendas') {
            novoEstoque[i.id] = Math.floor(Math.random() * 200) + 100;
          } else if (i.categoria === 'Consumíveis operacionais') {
            novoEstoque[i.id] = Math.floor(Math.random() * 5) + 1;
          } else if (i.categoria === 'Bebidas') {
            novoEstoque[i.id] = Math.floor(Math.random() * 24) + 12;
          } else if (i.isReceita) {
            novoEstoque[i.id] = parseFloat((Math.random() * 3 + 1).toFixed(2));
          } else if (i.unidadeBase === 'kg') {
            if (i.categoria.includes('Base') || i.categoria.includes('Queijos')) {
                novoEstoque[i.id] = parseFloat((Math.random() * 15 + 5).toFixed(2));
            } else {
                novoEstoque[i.id] = parseFloat((Math.random() * 5 + 1).toFixed(2));
            }
          } else if (i.id === 'i-ovo') {
            novoEstoque[i.id] = Math.floor(Math.random() * 30) + 30;
          } else {
            novoEstoque[i.id] = Math.floor(Math.random() * 10) + 5;
          }
        }
      });
      setEstoque(novoEstoque);
    });
  };

  const apagarDados = () => {
    sysConfirm("ATENÇÃO: Isso vai apagar TODAS as suas vendas, estoque e histórico de compras. Continuar?", async () => {
      setVendas([]);
      await supabase.from('vendas').delete().neq('id', '0');
      setEstoque({});
      setHistoricoListas([]);
    });
  };

  const publicarCardapio = () => {
    sysConfirm("Tem certeza que deseja aplicar essas mudanças no cardápio online ao vivo para os clientes?", async () => {
      // Usando supabase nativo para salvar no novo estado lido pelo ClientMenu
      await supabase.from('app_state').upsert({ key: "bellacasa:cardapio_publico", value: { pizzas, insumos } });
      alert("✅ Cardápio público atualizado com sucesso!");
    });
  };

  const renderModule = () => {
    switch (mod) {
      case "dashboard":
        return <Dashboard pizzas={pizzas} insumos={insumos} selecao={selecao} precos={precos}
          vendas={vendas} historicoListas={historicoListas} estoque={estoque} />;
      case "configuracoes":
        return <Configuracoes />;
      case "cardapio":
        return <GestaoCardapio pizzas={pizzas} setPizzas={setPizzas} insumos={insumos} setInsumos={setInsumos} selecao={selecao} precos={precos} estoque={estoque} publicarCardapio={publicarCardapio} />;
      case "frete":
        return <GestaoFrete frete={frete} setFrete={setFrete} />;
      case "preparos":
        return <Preparos insumos={insumos} estoque={estoque} setEstoque={setEstoque} pizzas={pizzas} />;
      case "receitas":
        return <Receitas pizzas={pizzas} setPizzas={setPizzas}
          insumos={insumos} setInsumos={setInsumos}
          selecao={selecao} precos={precos} setPrecos={setPrecos} />;
      case "analise":
        return <AnalisePreco pizzas={pizzas} setPizzas={setPizzas}
          insumos={insumos} selecao={selecao} precos={precos}
          concorrentes={concorrentes} setConcorrentes={setConcorrentes} publicarCardapio={publicarCardapio} />;
      case "fornecedores":
        return <Fornecedores insumos={insumos}
          fornecedores={fornecedores} setFornecedores={setFornecedores}
          precos={precos} setPrecos={setPrecos}
          selecao={selecao} setSelecao={setSelecao} />;
      case "insumos":
        return <Insumos insumos={insumos} setInsumos={setInsumos}
          fornecedores={fornecedores} precos={precos} selecao={selecao} irPara={irPara} />;
      case "estoque":
        return <Estoque insumos={insumos} fornecedores={fornecedores}
          precos={precos} selecao={selecao}
          estoque={estoque} setEstoque={setEstoque}
          historicoListas={historicoListas} vendas={vendas} />;
      case "compras":
        return <Compras pizzas={pizzas} insumos={insumos} fornecedores={fornecedores}
          precos={precos} selecao={selecao}
          qtdSemanal={qtdSemanal} setQtdSemanal={setQtdSemanal}
          qtdBebidas={qtdBebidas} setQtdBebidas={setQtdBebidas}
          historicoListas={historicoListas} setHistoricoListas={setHistoricoListas} />;
      case "vendas":
        return <Vendas pizzas={pizzas} insumos={insumos}
          vendas={vendas} setVendas={setVendas}
          estoque={estoque} setEstoque={setEstoque}
          selecao={selecao} precos={precos} />;
      case "financeiro":
        return <Financeiro pizzas={pizzas} insumos={insumos}
          selecao={selecao} precos={precos} vendas={vendas}
          finConfig={finConfig} setFinConfig={setFinConfig} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex" style={{ background: T.paper }}>
      <SysDialogs />
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,400;0,500;0,600;1,400&family=Manrope:wght@400;500;600&display=swap');
        body { font-family: 'Manrope', sans-serif; margin: 0; }
        ::selection { background: ${T.brick}30; color: ${T.ink}; }
        input[type=number]::-webkit-inner-spin-button,
        input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
        input[type=number] { -moz-appearance: textfield; }
        input[type=range] { accent-color: ${T.brick}; }
        .print-only { display: none; }
        @media print {
          @page { size: A4; margin: 1.5cm; }
          body { background: white !important; }
          .no-print { display: none !important; }
          .print-only { display: block !important; }
          aside.sidebar { display: none !important; }
          main.content { padding: 0 !important; margin: 0 !important; }
          .lista-impressao { background: white !important; }
          #lista-impressao-area { border: none !important; padding: 0 !important; }
          body.print-mode > div > main > div > *:not(#lista-impressao-area) { display: none !important; }
          body.print-mode #lista-impressao-area { box-shadow: none !important; border: none !important; }
        }
      `}</style>

      {/* SIDEBAR */}
      <aside className="sidebar w-60 sticky top-0 self-start min-h-screen flex flex-col no-print"
        style={{ background: T.ink, color: T.paper }}>
        <div className="px-5 pt-7 pb-5" style={{ borderBottom: `1px solid ${T.gold}30` }}>
          <div className="flex items-center gap-2 mb-1">
            <Flame size={18} style={{ color: T.brick }} />
            <span className="text-[10px] tracking-[0.3em] uppercase" style={{ color: T.cream }}>Forno a lenha</span>
          </div>
          <h1 className="font-serif text-3xl leading-none"
            style={{ fontFamily: "'Fraunces', serif", color: T.gold, fontStyle: "italic" }}>
            Bella Casa
          </h1>
          <p className="text-[10px] italic mt-1" style={{ color: T.cream }}>
            Pizzeria Napoletana · Est. 2025
          </p>
        </div>
        <nav className="flex-1 py-3">
          {MODULES.map((m, idx) => {
            if (m.cat) {
              return (
                <div key={`cat-${idx}`} className="px-5 pt-4 pb-1 text-[9px] tracking-[0.2em] uppercase opacity-50" style={{ color: T.cream, marginTop: idx > 0 ? '8px' : '0' }}>
                  {m.cat}
                </div>
              );
            }
            const ativo = mod === m.id;
            const Icon = m.icon;
            return (
              <button key={m.id} onClick={() => setMod(m.id)}
                className="w-full text-left px-5 py-3 transition-all flex items-center gap-3 relative"
                style={{
                  background: ativo ? T.brick + "20" : "transparent",
                  color: ativo ? T.gold : T.cream,
                }}>
                {ativo && (
                  <span className="absolute left-0 top-2 bottom-2 w-1"
                    style={{ background: T.gold }} />
                )}
                <Icon size={14} style={{ color: ativo ? T.gold : T.cream + "AA" }} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm leading-tight"
                    style={{ fontFamily: ativo ? "'Fraunces', serif" : "inherit",
                             fontStyle: ativo ? "italic" : "normal" }}>
                    {m.label}
                  </div>
                  <div className="text-[9px] italic opacity-50"
                    style={{ fontFamily: "'Fraunces', serif", color: ativo ? T.gold : T.cream }}>
                    {m.italian}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>
        <div className="px-5 py-4 text-[10px] italic flex flex-col gap-3"
          style={{ borderTop: `1px solid ${T.gold}30`, color: T.cream }}>
          <div>
            <div className="flex items-center gap-2">
              <Sparkles size={10} style={{ color: T.gold }} />
              <span>Persistência ativa</span>
            </div>
            <p className="mt-1 opacity-60">Os dados ficam salvos entre sessões.</p>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <button onClick={preencherDemo} className="px-2 py-1 bg-white/10 hover:bg-white/20 rounded transition-colors text-[9px] uppercase tracking-wider">Demo</button>
            <button onClick={apagarDados} className="px-2 py-1 bg-red-900/50 hover:bg-red-900/80 text-white rounded transition-colors text-[9px] uppercase tracking-wider">Zerar</button>
          </div>
        </div>
      </aside>

      {/* CONTEÚDO */}
      <main className="content flex-1 px-10 py-10" style={{ maxWidth: "calc(100% - 240px)" }}>
        {renderModule()}
      </main>
    </div>
  );
}

function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError("Credenciais inválidas ou conta inexistente.");
    else onLogin(data.session);
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 font-sans" style={{ background: '#f5f5f4' }}>
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-stone-200">
        <h1 className="text-3xl font-serif font-bold text-center mb-6 italic" style={{ color: '#b91c1c' }}>Bella Casa</h1>
        <p className="text-center text-sm text-stone-500 mb-8 uppercase tracking-widest">Painel Administrativo</p>
        
        {error && <div className="bg-red-50 text-red-700 border border-red-200 p-3 rounded mb-4 text-sm font-bold text-center">{error}</div>}
        
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wider font-bold text-stone-700 mb-1">E-mail</label>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} 
                   className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none" />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider font-bold text-stone-700 mb-1">Senha</label>
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)} 
                   className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none" />
          </div>
          <button type="submit" disabled={loading} 
                  className="w-full bg-red-700 hover:bg-red-800 text-white font-bold py-3 rounded-lg transition-colors mt-6 uppercase tracking-widest text-sm">
            {loading ? 'Entrando...' : 'Acessar Sistema'}
          </button>
        </form>
      </div>
    </div>
  );
}

const HORARIO_PADRAO = {
  padrao: {
    0: { ativo: true, abre: "18:00", fecha: "23:00" }, // Dom
    1: { ativo: false, abre: "18:00", fecha: "23:00" }, // Seg
    2: { ativo: true, abre: "18:00", fecha: "23:00" }, // Ter
    3: { ativo: true, abre: "18:00", fecha: "23:00" }, // Qua
    4: { ativo: true, abre: "18:00", fecha: "23:00" }, // Qui
    5: { ativo: true, abre: "18:00", fecha: "23:59" }, // Sex
    6: { ativo: true, abre: "18:00", fecha: "23:59" }, // Sab
  },
  excecoes: {}
};

const DIAS_SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

function Configuracoes() {
  const [aba, setAba] = useState('loja');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState(null);
  
  const [horario, setHorario] = usePersistedState("bellacasa:horario", HORARIO_PADRAO);
  const [lojaInfo, setLojaInfo] = usePersistedState("bellacasa:loja", { endereco: '', telefone: '', cidade: '' });
  const [frete, setFrete] = usePersistedState("bellacasa:frete", { cidade: '', bairros: [], taxaFixa: false, valorTaxaFixa: 0 });
  
  const [dataExcecao, setDataExcecao] = useState(hoje());

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) setEmail(data.user.email);
    });
  }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    const updates = {};
    if (email) updates.email = email;
    if (password) updates.password = password;
    
    const { error } = await supabase.auth.updateUser(updates);
    if (error) setMsg({ type: 'error', text: error.message });
    else {
      setMsg({ type: 'success', text: "Dados atualizados com sucesso." });
      setPassword('');
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const updatePadrao = (dia, campo, valor) => {
    setHorario(prev => {
      const padrao = prev?.padrao || HORARIO_PADRAO.padrao;
      return {
        ...prev,
        padrao: {
          ...padrao,
          [dia]: { ...padrao[dia], [campo]: valor }
        }
      };
    });
  };

  const addExcecao = () => {
    if (!dataExcecao) return;
    setHorario(prev => ({
      ...prev,
      excecoes: {
        ...prev.excecoes,
        [dataExcecao]: { ativo: false, abre: "18:00", fecha: "23:00" }
      }
    }));
  };

  const updateExcecao = (data, campo, valor) => {
    setHorario(prev => ({
      ...prev,
      excecoes: {
        ...prev.excecoes,
        [data]: { ...prev.excecoes[data], [campo]: valor }
      }
    }));
  };

  const removeExcecao = (data) => {
    setHorario(prev => {
      const novEx = { ...prev.excecoes };
      delete novEx[data];
      return { ...prev, excecoes: novEx };
    });
  };

  return (
    <>
      <SectionTitle kicker="Administração" title="Configurações" subtitle="Gerencie as configurações gerais da sua pizzaria" />
      
      <div className="flex gap-4 mb-8 border-b" style={{ borderColor: T.border }}>
         {['loja', 'horarios', 'entrega', 'conta'].map(tabId => {
            const labels = { loja: 'Informações da Loja', horarios: 'Horário de Funcionamento', entrega: 'Taxas de Entrega', conta: 'Conta de Acesso' };
            const isActive = aba === tabId;
            return (
               <button key={tabId} onClick={() => setAba(tabId)} className={`pb-3 px-2 font-bold text-sm transition-colors border-b-2`} style={{ borderColor: isActive ? T.brick : 'transparent', color: isActive ? T.brick : T.inkSoft }}>
                 {labels[tabId]}
               </button>
            );
         })}
      </div>

      <div className="max-w-4xl pb-16">
        
        {aba === 'loja' && (
          <Card className="p-6">
            <div className="flex items-center gap-3 mb-6" style={{ color: T.brick }}>
              <Store size={24} />
              <h3 className="font-serif text-2xl" style={{ fontFamily: "'Fraunces', serif" }}>Informações da Loja</h3>
            </div>
            <p className="text-sm text-inkSoft mb-6">Preencha os dados da sua pizzaria para que possamos utilizá-los na loja virtual e cálculos de rota de entrega.</p>
            
            <div className="space-y-4 max-w-xl">
               <div>
                  <label className="block text-xs uppercase tracking-wider font-bold mb-1" style={{ color: T.inkSoft }}>Endereço Completo</label>
                  <input type="text" value={lojaInfo.endereco || ''} onChange={e => setLojaInfo(prev => ({ ...prev, endereco: e.target.value }))}
                         placeholder="Av. Brasil, 123 - Centro"
                         className="w-full px-4 py-2 border rounded outline-none bg-transparent" style={{ borderColor: T.border }} />
               </div>
               <div>
                  <label className="block text-xs uppercase tracking-wider font-bold mb-1" style={{ color: T.inkSoft }}>Cidade / UF</label>
                  <input type="text" value={lojaInfo.cidade || ''} onChange={e => setLojaInfo(prev => ({ ...prev, cidade: e.target.value }))}
                         placeholder="São Paulo - SP"
                         className="w-full px-4 py-2 border rounded outline-none bg-transparent" style={{ borderColor: T.border }} />
               </div>
               <div>
                  <label className="block text-xs uppercase tracking-wider font-bold mb-1" style={{ color: T.inkSoft }}>WhatsApp da Pizzaria</label>
                  <input type="text" value={lojaInfo.telefone || ''} onChange={e => setLojaInfo(prev => ({ ...prev, telefone: e.target.value }))}
                         placeholder="(11) 99999-9999"
                         className="w-full px-4 py-2 border rounded outline-none bg-transparent" style={{ borderColor: T.border }} />
                  <p className="text-xs mt-1 opacity-60">Opcional. Se o WhatsApp for o mesmo número onde você receberá os pedidos, deixe em branco.</p>
               </div>
               <div>
                  <label className="block text-xs uppercase tracking-wider font-bold mb-1" style={{ color: T.inkSoft }}>Modo de abertura do WhatsApp (Computador)</label>
                  <select value={lojaInfo.whatsappModo || 'web'} onChange={e => setLojaInfo(prev => ({ ...prev, whatsappModo: e.target.value }))}
                          className="w-full px-4 py-2 border rounded outline-none bg-transparent" style={{ borderColor: T.border }}>
                    <option value="web" className="text-black">Navegador (WhatsApp Web)</option>
                    <option value="app" className="text-black">Aplicativo Instalado (Windows/Mac)</option>
                  </select>
                  <p className="text-xs mt-1 opacity-60">Se as abas do seu navegador não param de se duplicar, instale o WhatsApp no computador e troque para Aplicativo Instalado.</p>
               </div>
            </div>
          </Card>
        )}

        {aba === 'horarios' && (
          <Card className="p-6">
            <div className="flex items-center gap-3 mb-6" style={{ color: T.brick }}>
              <Store size={24} />
              <h3 className="font-serif text-2xl" style={{ fontFamily: "'Fraunces', serif" }}>Horário de Funcionamento</h3>
            </div>
            <p className="text-sm text-inkSoft mb-6">Defina os dias e horários padrão. Clientes não poderão fazer pedidos fora do horário de funcionamento.</p>
            
            <div className="space-y-3 mb-8">
              <h4 className="font-bold text-xs uppercase tracking-wider mb-2">Padrão Semanal</h4>
              {DIAS_SEMANA.map((nome, i) => {
                const config = horario?.padrao?.[i] || HORARIO_PADRAO.padrao[i];
                return (
                  <div key={i} className="flex items-center gap-4 py-2 border-b" style={{ borderColor: T.border + '50' }}>
                    <label className="flex items-center gap-2 w-32 cursor-pointer">
                      <input type="checkbox" checked={config.ativo} onChange={e => updatePadrao(i, 'ativo', e.target.checked)} />
                      <span className="text-sm font-bold" style={{ color: config.ativo ? T.ink : T.inkSoft }}>{nome}</span>
                    </label>
                    {config.ativo ? (
                      <div className="flex items-center gap-2">
                        <input type="time" value={config.abre} onChange={e => updatePadrao(i, 'abre', e.target.value)}
                               className="px-2 py-1 text-sm border rounded bg-transparent outline-none" style={{ borderColor: T.border }} />
                        <span className="text-sm" style={{ color: T.inkSoft }}>até</span>
                        <input type="time" value={config.fecha} onChange={e => updatePadrao(i, 'fecha', e.target.value)}
                               className="px-2 py-1 text-sm border rounded bg-transparent outline-none" style={{ borderColor: T.border }} />
                      </div>
                    ) : (
                      <span className="text-sm italic" style={{ color: T.brick }}>Fechado</span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="space-y-3">
              <h4 className="font-bold text-xs uppercase tracking-wider mb-2">Exceções e Feriados</h4>
              <div className="flex items-center gap-2 mb-4">
                <input type="date" value={dataExcecao} onChange={e => setDataExcecao(e.target.value)}
                       className="px-3 py-1.5 text-sm border rounded bg-transparent outline-none" style={{ borderColor: T.border }} />
                <Btn onClick={addExcecao} size="sm" icon={Plus}>Adicionar Exceção</Btn>
              </div>
              
              {Object.keys(horario.excecoes || {}).sort().map(data => {
                const exc = horario.excecoes[data];
                return (
                  <div key={data} className="flex items-center gap-4 py-2 border-b" style={{ borderColor: T.border + '50' }}>
                    <div className="w-32 text-sm font-bold" style={{ color: T.brick }}>{dataLegivel(data)}</div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={exc.ativo} onChange={e => updateExcecao(data, 'ativo', e.target.checked)} />
                      <span className="text-xs uppercase">Aberto</span>
                    </label>
                    {exc.ativo && (
                      <div className="flex items-center gap-2">
                        <input type="time" value={exc.abre} onChange={e => updateExcecao(data, 'abre', e.target.value)}
                               className="px-2 py-1 text-sm border rounded bg-transparent outline-none" style={{ borderColor: T.border }} />
                        <span>-</span>
                        <input type="time" value={exc.fecha} onChange={e => updateExcecao(data, 'fecha', e.target.value)}
                               className="px-2 py-1 text-sm border rounded bg-transparent outline-none" style={{ borderColor: T.border }} />
                      </div>
                    )}
                    <div className="flex-1 text-right">
                      <button onClick={() => removeExcecao(data)} className="p-1 hover:bg-red-50 text-red-600 rounded">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
              {Object.keys(horario.excecoes || {}).length === 0 && (
                <div className="text-xs italic" style={{ color: T.inkSoft }}>Nenhuma exceção cadastrada.</div>
              )}
            </div>
          </Card>
        )}

        {aba === 'entrega' && (
          <GestaoFrete frete={frete} setFrete={setFrete} />
        )}

        {aba === 'conta' && (
          <div className="grid grid-cols-2 gap-8">
            <Card className="p-6">
              <div className="flex items-center gap-3 mb-6" style={{ color: T.brick }}>
                <Key size={24} />
                <h3 className="font-serif text-2xl" style={{ fontFamily: "'Fraunces', serif" }}>Credenciais de Acesso</h3>
              </div>
              {msg && (
                <div className={`p-3 rounded mb-6 text-sm font-bold ${msg.type === 'error' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-green-50 text-green-700 border border-green-200'}`}>
                  {msg.text}
                </div>
              )}
              <form onSubmit={handleUpdate} className="space-y-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider font-bold mb-1" style={{ color: T.inkSoft }}>E-mail de Acesso</label>
                  <input type="email" required value={email} onChange={e => setEmail(e.target.value)} 
                         className="w-full px-4 py-2 border rounded outline-none bg-transparent" style={{ borderColor: T.border }} />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider font-bold mb-1" style={{ color: T.inkSoft }}>Nova Senha (opcional)</label>
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} 
                         placeholder="Deixe em branco para manter a atual"
                         className="w-full px-4 py-2 border rounded outline-none bg-transparent" style={{ borderColor: T.border }} />
                </div>
                <div className="pt-4">
                  <Btn submit variant="primary" icon={Save} disabled={loading}>{loading ? 'Salvando...' : 'Atualizar Credenciais'}</Btn>
                </div>
              </form>
            </Card>
            
            <Card className="p-6 h-fit bg-red-50 border-red-100">
              <div className="flex items-center gap-3 mb-4 text-red-800">
                <LogOut size={24} />
                <h3 className="font-serif text-xl" style={{ fontFamily: "'Fraunces', serif" }}>Encerrar Sessão</h3>
              </div>
              <p className="text-sm text-red-700 mb-6">Ao sair, você precisará informar seu e-mail e senha novamente para acessar o painel.</p>
              <button onClick={handleLogout} className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white rounded font-bold uppercase tracking-wider text-xs transition-colors">
                Sair do Sistema
              </button>
            </Card>
          </div>
        )}
      </div>
    </>
  );
}

export default function AppWrapper() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) return null;
  if (!session) return <LoginScreen onLogin={setSession} />;
  
  return <App />;
}
