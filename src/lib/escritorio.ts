// Pure helpers for the "Escritório IA" admin module (client-safe, tested).
export const SEGMENTOS = ["Construtora/Incorporadora", "Administradora", "Engenharia/Arquitetura", "Outro"] as const;
export const CIDADES_IA = ["Porto Belo", "Itapema", "Balneário Camboriú", "Camboriú", "Itajaí"] as const;
export const STATUS_CONTATO = ["Novo", "A abordar", "Mensagem enviada", "Respondeu", "Reunião", "Orçamento solicitado", "Cliente", "Não interessado"] as const;
export const CANAIS = ["Instagram", "Facebook", "TikTok", "YouTube", "Google"] as const;
export const STATUS_CONTEUDO = ["Ideia", "Roteiro", "Gravado", "Editando", "Agendado", "Publicado"] as const;
export const STATUS_AFILIADO = ["Ideia", "Em análise", "Link ativo", "Descartado"] as const;

export const brl = (v: number) => (Number(v) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export function dataBR(iso: string | null | undefined) {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return y && m && d ? `${d}/${m}/${y}` : "—";
}
export const digitos = (s: string) => (s || "").replace(/\D/g, "");
const semAcento = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Brazilian phone to wa.me number: adds 55 when missing. */
export function waNumero(tel: string) {
  const d = digitos(tel);
  if (!d) return "";
  return d.length <= 11 ? `55${d}` : d;
}
export function mensagemPadrao(c: { nome: string; cidade: string }) {
  const nome = c.nome.trim();
  const cidade = c.cidade.trim() || "Porto Belo";
  return `Olá${nome ? `, ${nome}` : ""}! Tudo bem?\n\nAqui é da RENOVAR BR, empresa especializada em pintura, reforma e acabamento, atendendo ${cidade} e região.\n\nPodemos apresentar nosso trabalho e realizar uma avaliação e orçamento gratuitos, sem compromisso?\n\nNosso site para conhecer melhor nosso trabalho:\nhttps://renovarbr.online`;
}
export const waLink = (tel: string, msg: string) => `https://wa.me/${waNumero(tel)}?text=${encodeURIComponent(msg)}`;

/** Monthly summary; mes = "YYYY-MM". */
export function resumoMes(lancs: { tipo: string; valor: number | string; data: string }[], mes: string) {
  let entradas = 0, saidas = 0;
  for (const l of lancs) {
    if (!l.data?.startsWith(mes)) continue;
    const v = Number(l.valor) || 0;
    if (l.tipo === "receita") entradas += v; else saidas += v;
  }
  const r = (n: number) => Math.round(n * 100) / 100;
  return { entradas: r(entradas), saidas: r(saidas), saldo: r(entradas - saidas) };
}

/** AI cost estimate: prices are per 1 million tokens. */
export function custoIA(tokEntrada: number, tokSaida: number, precoEntrada: number, precoSaida: number) {
  const c = (Math.max(0, tokEntrada) / 1e6) * Math.max(0, precoEntrada) + (Math.max(0, tokSaida) / 1e6) * Math.max(0, precoSaida);
  return Math.round(c * 1e6) / 1e6;
}

export type LinhaCsv = { nome: string; segmento: string; cidade: string; telefone: string; email: string; erro?: string; duplicado?: boolean };

function splitLinha(linha: string, sep: string) {
  const out: string[] = []; let cur = ""; let q = false;
  for (let i = 0; i < linha.length; i++) {
    const ch = linha[i]!;
    if (ch === '"') { if (q && linha[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
    else if (ch === sep && !q) { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

function casar<T extends string>(v: string, lista: readonly T[]): T | "" {
  const n = semAcento(v);
  return lista.find((x) => semAcento(x) === n) ?? lista.find((x) => n && semAcento(x).startsWith(n)) ?? "";
}

const SINONIMOS: Record<string, string[]> = {
  nome: ["nome", "empresa", "razao social", "nome da empresa", "contato", "cliente", "nome fantasia"],
  segmento: ["segmento", "ramo", "tipo", "categoria", "setor"],
  cidade: ["cidade", "municipio", "local", "localidade"],
  telefone: ["telefone", "fone", "celular", "whatsapp", "whats", "tel", "contato telefone", "telefone/whatsapp"],
  email: ["email", "e-mail", "e mail", "correio eletronico"],
};

/** Maps header cells to field indexes using common Portuguese synonyms. */
export function mapearColunas(cab: string[]) {
  const n = cab.map((h) => semAcento(String(h ?? "")).replace(/[_.]/g, " ").replace(/\s+/g, " ").trim());
  const m: Record<string, number> = {};
  for (const [campo, sins] of Object.entries(SINONIMOS)) {
    let i = n.findIndex((h) => sins.includes(h));
    if (i < 0) i = n.findIndex((h) => sins.some((s) => s.length > 3 && h.includes(s)));
    if (i >= 0 && !Object.values(m).includes(i)) m[campo] = i;
  }
  return m;
}

/** Validates table rows (first row = header) from CSV or a spreadsheet tab. */
export function parseLinhas(tabela: unknown[][], existentes: { telefone: string; email: string }[] = []) {
  const linhas = tabela.map((l) => (l ?? []).map((c) => (c == null ? "" : String(c).trim()))).filter((l) => l.some(Boolean));
  if (!linhas.length) return { erro: "Planilha vazia.", linhas: [] as LinhaCsv[], colunas: {} as Record<string, number> };
  const m = mapearColunas(linhas[0]!);
  if (m["nome"] == null) return { erro: "Não encontrei a coluna de nome (ex.: nome, empresa, razão social).", linhas: [] as LinhaCsv[], colunas: m };
  if (m["telefone"] == null && m["email"] == null) return { erro: "Não encontrei coluna de telefone nem de e-mail.", linhas: [] as LinhaCsv[], colunas: m };
  const tels = new Set(existentes.map((e) => digitos(e.telefone)).filter(Boolean));
  const mails = new Set(existentes.map((e) => e.email.trim().toLowerCase()).filter(Boolean));
  const out: LinhaCsv[] = linhas.slice(1).map((c) => {
    const g = (k: string) => (m[k] == null ? "" : c[m[k]!] ?? "");
    const r: LinhaCsv = { nome: g("nome"), segmento: casar(g("segmento"), SEGMENTOS) || "Outro", cidade: casar(g("cidade"), CIDADES_IA) || g("cidade"), telefone: g("telefone"), email: g("email").toLowerCase() };
    if (!r.nome) r.erro = "Sem nome";
    else if (r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) r.erro = "E-mail inválido";
    const t = digitos(r.telefone);
    if ((t && tels.has(t)) || (r.email && mails.has(r.email))) r.duplicado = true;
    if (t) tels.add(t);
    if (r.email) mails.add(r.email);
    return r;
  });
  return { erro: null, linhas: out, colunas: m };
}

/** Parses CSV (comma or semicolon) into validated rows. */
export function parseCsv(texto: string, existentes: { telefone: string; email: string }[] = []) {
  const linhas = texto.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  if (!linhas.length) return parseLinhas([], existentes);
  const sep = (linhas[0]!.match(/;/g)?.length ?? 0) > (linhas[0]!.match(/,/g)?.length ?? 0) ? ";" : ",";
  return parseLinhas(linhas.map((l) => splitLinha(l, sep)), existentes);
}

/** Deletes the given prospecting contacts only after the typed confirmation "APAGAR". Touches only ia_contatos. */
export type ClienteApagar = { from: (t: "ia_contatos") => { delete: (o: { count: "exact" }) => { in: (c: "id", ids: string[]) => PromiseLike<{ error: { message: string } | null; count: number | null }> } } };
export async function apagarTodosContatos(db: ClienteApagar, ids: string[], confirmacao: string): Promise<{ ok: boolean; removidos: number; erro?: string }> {
  if (confirmacao.trim() !== "APAGAR" || ids.length === 0) return { ok: false, removidos: 0 };
  const { error, count } = await db.from("ia_contatos").delete({ count: "exact" }).in("id", ids);
  if (error) return { ok: false, removidos: 0, erro: error.message };
  return { ok: true, removidos: count ?? ids.length };
}
