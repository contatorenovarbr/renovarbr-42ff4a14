import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ArrowLeft, MessageCircle, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Crud, inp, useTabela, type Campo, type Row } from "@/components/escritorio/Crud";
import {
  SEGMENTOS, CIDADES_IA, STATUS_CONTATO, CANAIS, STATUS_CONTEUDO, STATUS_AFILIADO,
  brl, dataBR, mensagemPadrao, waLink, waNumero, resumoMes, custoIA, parseCsv, parseLinhas, apagarTodosContatos, type LinhaCsv,
} from "@/lib/escritorio";

const ABAS = [
  ["painel", "Painel"], ["prospeccao", "Prospecção"], ["financeiro", "Financeiro"],
  ["conteudo", "Conteúdo"], ["afiliados", "Afiliados"], ["custo", "Custo de IA"],
] as const;
type Aba = (typeof ABAS)[number][0];

export const Route = createFileRoute("/_authenticated/admin/escritorio")({
  validateSearch: (s: Record<string, unknown>): { aba?: Aba } => {
    const a = s["aba"];
    return ABAS.some(([k]) => k === a) ? { aba: a as Aba } : {};
  },
  head: () => ({ meta: [
    { title: "Escritório IA — Renovar BR" },
    { name: "description", content: "Área interna de prospecção, financeiro e conteúdo da Renovar BR." },
    { property: "og:title", content: "Escritório IA — Renovar BR" },
    { property: "og:description", content: "Área interna de prospecção, financeiro e conteúdo da Renovar BR." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: Escritorio,
});

const mesAtual = () => new Date().toISOString().slice(0, 7);

function Escritorio() {
  const { aba = "painel" } = Route.useSearch();
  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-5">
      <Link to="/admin" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Catálogo</Link>
      <h1 className="text-2xl font-extrabold">Escritório <span className="text-primary">IA</span></h1>
      <nav aria-label="Seções do Escritório IA" className="-mx-4 mt-4 mb-6 flex gap-2 overflow-x-auto border-b border-border px-4 pb-2">
        {ABAS.map(([k, l]) => (
          <Link key={k} to="/admin/escritorio" search={{ aba: k }}
            className={`shrink-0 rounded-md px-3 py-2 text-sm font-medium ${aba === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>{l}</Link>
        ))}
      </nav>
      {aba === "painel" && <Painel />}
      {aba === "prospeccao" && <Prospeccao />}
      {aba === "financeiro" && <Financeiro />}
      {aba === "conteudo" && <Conteudo />}
      {aba === "afiliados" && <Afiliados />}
      {aba === "custo" && <CustoIA />}
    </main>
  );
}

function Card({ t, v, s }: { t: string; v: string | number; s?: string | undefined }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{t}</p>
      <p className="mt-1 text-2xl font-bold">{v}</p>
      {s && <p className="text-xs text-muted-foreground">{s}</p>}
    </div>
  );
}

function Painel() {
  const c = useTabela("ia_contatos", "created_at");
  const l = useTabela("ia_lancamentos", "data");
  const ct = useTabela("ia_conteudos", "created_at");
  if (c.isLoading || l.isLoading || ct.isLoading) return <p className="py-8 text-center text-muted-foreground">Carregando…</p>;
  if (c.error || l.error || ct.error) return <p className="py-8 text-center text-destructive">Erro ao carregar o painel.</p>;
  const contatos = c.data ?? [];
  const r = resumoMes((l.data ?? []) as never, mesAtual());
  const hoje = new Date().toISOString().slice(0, 10);
  const abordar = contatos.filter((x) => x["status"] === "A abordar" || x["status"] === "Novo" || (x["proximo_contato"] && String(x["proximo_contato"]) <= hoje && x["status"] !== "Cliente" && x["status"] !== "Não interessado")).length;
  const planejados = (ct.data ?? []).filter((x) => x["status"] !== "Publicado").length;
  const vazio = !contatos.length && !(l.data ?? []).length && !(ct.data ?? []).length;
  return (
    <div className="space-y-4">
      {vazio && <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">Ainda não há dados cadastrados. Os números abaixo vão se preencher conforme você cadastrar contatos, lançamentos e conteúdos.</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Card t="Leads" v={contatos.length} />
        <Card t="Para abordar" v={abordar} s="Novos, a abordar ou com contato vencido" />
        <Card t="Orçamentos solicitados" v={contatos.filter((x) => x["status"] === "Orçamento solicitado").length} />
        <Card t="Despesas do mês" v={brl(r.saidas)} />
        <Card t="Saldo do mês" v={brl(r.saldo)} s={`Entradas ${brl(r.entradas)}`} />
        <Card t="Conteúdos planejados" v={planejados} />
      </div>
    </div>
  );
}

function Importar({ existentes }: { existentes: Row[] }) {
  const qc = useQueryClient();
  const [prev, setPrev] = useState<LinhaCsv[] | null>(null);
  const [pularDup, setPularDup] = useState(true);
  const [gravando, setGravando] = useState(false);
  const [abas, setAbas] = useState<{ nome: string; linhas: unknown[][] }[] | null>(null);
  const [aba, setAba] = useState(0);
  const [colunas, setColunas] = useState<string[]>([]);
  const lista = () => existentes.map((e) => ({ telefone: String(e["telefone"] ?? ""), email: String(e["email"] ?? "") }));
  function aplicar(tab: unknown[][]) {
    const r = parseLinhas(tab, lista());
    const cab = (tab[0] ?? []).map((c) => String(c ?? ""));
    setColunas(Object.entries(r.colunas).map(([k, i]) => `${k} ← "${cab[i] ?? ""}"`));
    if (r.erro) { toast.error(r.erro); setPrev(null); return; }
    setPrev(r.linhas);
  }
  async function ler(file: File) {
    try {
      if (/\.csv$/i.test(file.name) || file.type === "text/csv") {
        setAbas(null);
        const r = parseCsv(await file.text(), lista());
        if (r.erro) { toast.error(r.erro); return; }
        setColunas(Object.keys(r.colunas));
        setPrev(r.linhas);
        return;
      }
      const XLSX = await import("xlsx");
      const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
      const t = wb.SheetNames.map((nome) => ({ nome, linhas: XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[nome]!, { header: 1, raw: false, defval: "" }) }));
      if (!t.length) { toast.error("A planilha não tem abas."); return; }
      setAbas(t); setAba(0); aplicar(t[0]!.linhas);
    } catch {
      toast.error("Não foi possível ler o arquivo. Envie .xlsx, .xls ou .csv.");
    }
  }
  const validas = (prev ?? []).filter((x) => !x.erro && !(pularDup && x.duplicado));
  async function gravar() {
    setGravando(true);
    const { error } = await supabase.from("ia_contatos").insert(validas.map(({ nome, segmento, cidade, telefone, email }) => ({ nome, segmento, cidade, telefone, email })) as never);
    setGravando(false);
    if (error) { toast.error(`Falha na importação: ${error.message}`); return; }
    toast.success(`${validas.length} contato(s) importado(s)`);
    setPrev(null); setAbas(null);
    qc.invalidateQueries({ queryKey: ["ia"] });
  }
  return (
    <div className="rounded-lg border border-border bg-card p-3 text-sm">
      <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
        <Upload className="h-4 w-4" /> Importar planilha (Excel ou CSV)
        <input type="file" accept=".csv,.xlsx,.xls,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) ler(f); e.target.value = ""; }} />
      </label>
      <p className="mt-1 text-xs text-muted-foreground">Aceita .xlsx, .xls e .csv. Colunas reconhecidas: nome (ou empresa), segmento, cidade, telefone (ou WhatsApp/celular), e-mail.</p>
      {abas && abas.length > 1 && (
        <label className="mt-2 block"><span className="mb-1 block text-xs text-muted-foreground">Aba da planilha</span>
          <select value={aba} onChange={(e) => { const i = Number(e.target.value); setAba(i); aplicar(abas[i]!.linhas); }} className={inp}>
            {abas.map((a, i) => <option key={a.nome} value={i}>{a.nome}</option>)}
          </select></label>
      )}
      {prev && colunas.length > 0 && <p className="mt-2 text-xs text-muted-foreground">Colunas encontradas: {colunas.join(" · ")}</p>}
      {prev && (
        <div className="mt-3 space-y-2">
          <p>{prev.length} linha(s) · {prev.filter((x) => x.erro).length} com erro · {prev.filter((x) => x.duplicado).length} duplicada(s)</p>
          <label className="flex items-center gap-2"><input type="checkbox" checked={pularDup} onChange={(e) => setPularDup(e.target.checked)} /> Ignorar duplicados (mesmo telefone ou e-mail)</label>
          <div className="max-h-64 overflow-auto rounded border border-border">
            <table className="w-full text-xs">
              <thead className="bg-muted"><tr>{["Nome", "Segmento", "Cidade", "Telefone", "E-mail", "Situação"].map((h) => <th key={h} className="p-2 text-left">{h}</th>)}</tr></thead>
              <tbody>{prev.map((x, i) => (
                <tr key={i} className="border-t border-border">
                  <td className="p-2">{x.nome}</td><td className="p-2">{x.segmento}</td><td className="p-2">{x.cidade}</td><td className="p-2">{x.telefone}</td><td className="p-2">{x.email}</td>
                  <td className={`p-2 ${x.erro ? "text-destructive" : x.duplicado ? "text-primary" : ""}`}>{x.erro ?? (x.duplicado ? "Duplicado" : "OK")}</td>
                </tr>))}</tbody>
            </table>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setPrev(null)} className="rounded-md border border-border px-3 py-2">Cancelar</button>
            <button disabled={!validas.length || gravando} onClick={gravar} className="rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-60">{gravando ? "Gravando…" : `Gravar ${validas.length}`}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Whats({ r }: { r: Row }) {
  const [aberto, setAberto] = useState(false);
  const [msg, setMsg] = useState(() => mensagemPadrao({ nome: String(r["nome"] ?? ""), cidade: String(r["cidade"] ?? "") }));
  const tel = String(r["telefone"] ?? "");
  return (
    <>
      <button aria-label="Mensagem WhatsApp" onClick={() => setAberto(true)} className="rounded-md border border-border p-2 hover:border-primary"><MessageCircle className="h-4 w-4" /></button>
      {aberto && (
        <div role="dialog" aria-modal="true" aria-label="Mensagem WhatsApp" className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center">
          <div className="w-full max-w-lg rounded-t-xl border border-border bg-card p-5 sm:rounded-xl">
            <h3 className="mb-2 font-bold">Mensagem para {String(r["nome"])}</h3>
            <textarea rows={6} value={msg} onChange={(e) => setMsg(e.target.value)} className={inp} />
            <p className="mt-2 text-xs text-muted-foreground">Nada é enviado automaticamente. Você revisa e envia no próprio WhatsApp.</p>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <button onClick={() => setAberto(false)} className="rounded-md border border-border px-3 py-2 text-sm">Fechar</button>
              <button onClick={async () => { await navigator.clipboard.writeText(msg); toast.success("Mensagem copiada"); }} className="rounded-md border border-border px-3 py-2 text-sm">Copiar</button>
              <button disabled={!waNumero(tel)} onClick={() => { if (confirm("Abrir o WhatsApp com esta mensagem? Você confirma o envio lá.")) window.open(waLink(tel, msg), "_blank", "noopener"); }}
                className="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">Abrir WhatsApp</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ApagarTodos({ contatos }: { contatos: Row[] }) {
  const qc = useQueryClient();
  const [etapa, setEtapa] = useState<0 | 1 | 2>(0);
  const [txt, setTxt] = useState("");
  const [busy, setBusy] = useState(false);
  const n = contatos.length;
  const fechar = () => { setEtapa(0); setTxt(""); };
  async function confirmar() {
    setBusy(true);
    const r = await apagarTodosContatos(supabase as never, contatos.map((c) => c.id), txt);
    setBusy(false);
    if (!r.ok) { toast.error(r.erro ? `Falha ao apagar. Nada foi removido: ${r.erro}` : "Digite APAGAR para confirmar."); return; }
    toast.success(`${r.removidos} contato(s) removido(s)`);
    fechar();
    qc.invalidateQueries({ queryKey: ["ia"] });
  }
  return (
    <>
      <button type="button" disabled={n === 0} onClick={() => setEtapa(1)}
        className="inline-flex items-center gap-2 rounded-md border border-destructive/60 px-3 py-2 text-sm font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-40">
        <Trash2 className="h-4 w-4" aria-hidden /> Apagar todos
      </button>
      {etapa > 0 && (
        <div role="dialog" aria-modal="true" aria-label="Apagar todos os contatos" className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center">
          <div className="w-full max-w-md rounded-t-xl border border-destructive/50 bg-card p-5 sm:rounded-xl">
            <h3 className="font-bold text-destructive">Apagar todos os contatos?</h3>
            <p className="mt-2 text-sm">Serão apagados <strong>{n} contato(s)</strong> da Prospecção. Esta ação não pode ser desfeita. Nenhum outro dado é afetado.</p>
            {etapa === 2 && (
              <label className="mt-4 block text-sm font-semibold">Digite APAGAR para confirmar
                <input autoFocus value={txt} onChange={(e) => setTxt(e.target.value)} className={`${inp} mt-1`} />
              </label>
            )}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button type="button" onClick={fechar} className="rounded-md border border-border px-3 py-2 text-sm">Cancelar</button>
              {etapa === 1 ? (
                <button type="button" onClick={() => setEtapa(2)} className="rounded-md bg-destructive px-3 py-2 text-sm font-semibold text-destructive-foreground">Continuar</button>
              ) : (
                <button type="button" disabled={busy || txt.trim() !== "APAGAR"} onClick={confirmar} className="rounded-md bg-destructive px-3 py-2 text-sm font-semibold text-destructive-foreground disabled:opacity-50">
                  {busy ? "Apagando…" : "Confirmar exclusão"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const camposContato: Campo[] = [
  { k: "nome", label: "Nome / empresa", obrig: true, lista: true },
  { k: "segmento", label: "Segmento", tipo: "select", opcoes: SEGMENTOS, lista: true },
  { k: "cidade", label: "Cidade", tipo: "select", opcoes: CIDADES_IA, lista: true },
  { k: "telefone", label: "Telefone", lista: true },
  { k: "email", label: "E-mail", tipo: "email" },
  { k: "status", label: "Status", tipo: "select", opcoes: STATUS_CONTATO, lista: true },
  { k: "ultima_interacao", label: "Última interação", tipo: "date", fmt: (v) => dataBR(v as string) },
  { k: "proximo_contato", label: "Próximo contato", tipo: "date", lista: true, fmt: (v) => dataBR(v as string) },
  { k: "observacoes", label: "Observações", tipo: "textarea" },
];

function Prospeccao() {
  const { data = [] } = useTabela("ia_contatos", "created_at");
  return <Crud tabela="ia_contatos" ordem="created_at" titulo="Prospecção WhatsApp" campos={camposContato}
    vazio="Nenhum contato ainda. Cadastre ou importe sua planilha CSV."
    filtros={[{ k: "status", label: "Status", opcoes: STATUS_CONTATO }, { k: "segmento", label: "Segmento", opcoes: SEGMENTOS }, { k: "cidade", label: "Cidade", opcoes: CIDADES_IA }]}
    topo={<div className="space-y-2"><div className="flex justify-end"><ApagarTodos contatos={data} /></div><Importar existentes={data} /></div>} acoes={(r) => <Whats r={r} />} />;
}

function Financeiro() {
  const [mes, setMes] = useState(mesAtual());
  const [cat, setCat] = useState("");
  const { data = [] } = useTabela("ia_lancamentos", "data");
  const { data: emps = [] } = useQuery({
    queryKey: ["ia", "emps"],
    queryFn: async () => (await supabase.from("empreendimentos").select("id,titulo").order("titulo")).data ?? [],
  });
  const nomeEmp = useMemo(() => Object.fromEntries(emps.map((e) => [e.id, e.titulo])), [emps]);
  const r = resumoMes(data.filter((x) => !cat || x["categoria"] === cat) as never, mes);
  const cats = [...new Set(data.map((x) => String(x["categoria"] ?? "")).filter(Boolean))].sort();
  const campos: Campo[] = [
    { k: "tipo", label: "Tipo", tipo: "select", opcoes: [{ v: "receita", l: "Receita" }, { v: "despesa", l: "Despesa" }], obrig: true, lista: true, fmt: (v) => v === "receita" ? <span className="text-green-500">Receita</span> : <span className="text-primary">Despesa</span> },
    { k: "descricao", label: "Descrição", obrig: true, lista: true },
    { k: "categoria", label: "Categoria", lista: true },
    { k: "valor", label: "Valor (R$)", tipo: "number", obrig: true, lista: true, fmt: (v) => brl(Number(v)) },
    { k: "data", label: "Data", tipo: "date", obrig: true, lista: true, fmt: (v) => dataBR(v as string) },
    { k: "empreendimento_id", label: "Empreendimento (opcional)", tipo: "select", opcoes: emps.map((e) => ({ v: e.id, l: e.titulo })), lista: true, fmt: (v) => (v ? nomeEmp[v as string] ?? "—" : "—") },
    { k: "observacao", label: "Observação", tipo: "textarea" },
  ];
  return <Crud tabela="ia_lancamentos" ordem="data" titulo="Financeiro" campos={campos}
    vazio="Nenhum lançamento ainda. Estes lançamentos são separados dos custos dos orçamentos."
    extraFiltro={(x) => String(x["data"] ?? "").startsWith(mes) && (!cat || x["categoria"] === cat)}
    topo={
      <div className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="text-sm"><span className="mb-1 block text-muted-foreground">Mês</span><input type="month" value={mes} onChange={(e) => setMes(e.target.value || mesAtual())} className={inp} /></label>
          <label className="text-sm"><span className="mb-1 block text-muted-foreground">Categoria</span>
            <select value={cat} onChange={(e) => setCat(e.target.value)} className={inp}><option value="">Todas</option>{cats.map((c) => <option key={c}>{c}</option>)}</select></label>
        </div>
        <div className="grid grid-cols-3 gap-2"><Card t="Entradas" v={brl(r.entradas)} /><Card t="Saídas" v={brl(r.saidas)} /><Card t="Saldo" v={brl(r.saldo)} /></div>
      </div>
    } />;
}

function Conteudo() {
  const campos: Campo[] = [
    { k: "tema", label: "Tema", obrig: true, lista: true },
    { k: "canal", label: "Canal", tipo: "select", opcoes: CANAIS, lista: true },
    { k: "formato", label: "Formato (reels, carrossel, vídeo…)", lista: true },
    { k: "status", label: "Status", tipo: "select", opcoes: STATUS_CONTEUDO, lista: true },
    { k: "data_prevista", label: "Data prevista", tipo: "date", lista: true, fmt: (v) => dataBR(v as string) },
    { k: "link", label: "Link do material", tipo: "url" },
    { k: "legenda", label: "Legenda", tipo: "textarea" },
    { k: "hashtags", label: "Hashtags", tipo: "textarea" },
  ];
  return <Crud tabela="ia_conteudos" ordem="data_prevista" titulo="Conteúdo e divulgação" campos={campos}
    vazio="Nenhuma ideia ainda. Sugestões de tema: restauração de fachada, equipe especializada, equipamentos, câmera POV, drone/mapeamento, relatórios técnicos — use fotos reais das suas obras."
    filtros={[{ k: "canal", label: "Canal", opcoes: CANAIS }, { k: "status", label: "Status", opcoes: STATUS_CONTEUDO }]} />;
}

function Afiliados() {
  const campos: Campo[] = [
    { k: "nome", label: "Produto", obrig: true, lista: true },
    { k: "categoria", label: "Categoria", lista: true },
    { k: "url", label: "Link de afiliado", tipo: "url", fmt: (v) => v ? <a href={String(v)} target="_blank" rel="noopener noreferrer" className="text-primary underline">abrir</a> : "—", lista: true },
    { k: "comissao", label: "Comissão estimada (%)", tipo: "number", lista: true, fmt: (v) => (v == null ? "—" : `${Number(v).toLocaleString("pt-BR")}%`) },
    { k: "status", label: "Status", tipo: "select", opcoes: STATUS_AFILIADO, lista: true },
    { k: "observacoes", label: "Observações", tipo: "textarea" },
  ];
  return <Crud tabela="ia_afiliados" ordem="created_at" titulo="Afiliados e produtos" campos={campos}
    vazio="Nenhum produto ainda. Nada é comprado ou publicado automaticamente."
    filtros={[{ k: "status", label: "Status", opcoes: STATUS_AFILIADO }]} />;
}

function CustoIA() {
  const [v, setV] = useState({ te: "", ts: "", pe: "", ps: "", usd: "" });
  const n = (s: string) => Number(s.replace(",", ".")) || 0;
  const usd = custoIA(n(v.te), n(v.ts), n(v.pe), n(v.ps));
  const campos: [keyof typeof v, string][] = [["te", "Tokens de entrada"], ["ts", "Tokens de saída"], ["pe", "Preço por 1 milhão (entrada, US$)"], ["ps", "Preço por 1 milhão (saída, US$)"], ["usd", "Cotação do dólar (R$, opcional)"]];
  return (
    <section className="max-w-xl space-y-4">
      <h2 className="text-xl font-bold">Calculadora de custo de IA</h2>
      <p className="text-sm text-muted-foreground">Estimativa simples com os preços que você informar. Não consulta nenhum serviço nem usa chaves.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {campos.map(([k, l]) => (
          <label key={k} className="text-sm"><span className="mb-1 block text-muted-foreground">{l}</span>
            <input inputMode="decimal" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={inp} /></label>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Card t="Estimativa (US$)" v={usd.toLocaleString("pt-BR", { style: "currency", currency: "USD", maximumFractionDigits: 4 })} />
        <Card t="Estimativa (R$)" v={n(v.usd) ? brl(usd * n(v.usd)) : "—"} s={n(v.usd) ? undefined : "Informe a cotação"} />
      </div>
    </section>
  );
}
