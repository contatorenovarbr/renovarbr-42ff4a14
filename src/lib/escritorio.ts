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
  const nome = c.nome.trim() || "tudo bem";
  return `Olá, ${nome}! Aqui é da Renovar BR, empresa de pintura, reforma e acabamento${c.cidade ? ` atendendo ${c.cidade}` : ""} e região. Podemos apresentar nosso trabalho e enviar um orçamento sem compromisso?`;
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

/** Parses CSV with columns nome, segmento, cidade, telefone, email (comma or semicolon). */
export function parseCsv(texto: string, existentes: { telefone: string; email: string }[] = []) {
  const linhas = texto.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  if (!linhas.length) return { erro: "Arquivo vazio.", linhas: [] as LinhaCsv[] };
  const sep = (linhas[0]!.match(/;/g)?.length ?? 0) > (linhas[0]!.match(/,/g)?.length ?? 0) ? ";" : ",";
  const cab = splitLinha(linhas[0]!, sep).map((h) => semAcento(h).replace("e-mail", "email"));
  const idx = (k: string) => cab.indexOf(k);
  const faltam = ["nome", "segmento", "cidade", "telefone", "email"].filter((k) => idx(k) < 0);
  if (faltam.length) return { erro: `Colunas ausentes: ${faltam.join(", ")}.`, linhas: [] as LinhaCsv[] };
  const tels = new Set(existentes.map((e) => digitos(e.telefone)).filter(Boolean));
  const mails = new Set(existentes.map((e) => e.email.trim().toLowerCase()).filter(Boolean));
  const out: LinhaCsv[] = linhas.slice(1).map((l) => {
    const c = splitLinha(l, sep);
    const g = (k: string) => c[idx(k)] ?? "";
    const r: LinhaCsv = { nome: g("nome"), segmento: casar(g("segmento"), SEGMENTOS) || "Outro", cidade: casar(g("cidade"), CIDADES_IA) || g("cidade"), telefone: g("telefone"), email: g("email").toLowerCase() };
    if (!r.nome) r.erro = "Sem nome";
    else if (r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) r.erro = "E-mail inválido";
    const t = digitos(r.telefone);
    if ((t && tels.has(t)) || (r.email && mails.has(r.email))) r.duplicado = true;
    if (t) tels.add(t);
    if (r.email) mails.add(r.email);
    return r;
  });
  return { erro: null, linhas: out };
}
