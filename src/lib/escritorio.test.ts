import { describe, it, expect } from "vitest";
import { parseLinhas, parseCsv, resumoMes, custoIA, waNumero, dataBR } from "./escritorio";
import { mensagemPadrao, apagarTodosContatos } from "./escritorio";

describe("escritorio", () => {
  it("rejeita CSV sem colunas obrigatórias", () => {
    expect(parseCsv("nome,cidade\nA,Itapema").erro).toMatch(/telefone/);
    expect(parseCsv("cidade,telefone\nItapema,1").erro).toMatch(/nome/);
  });
  it("marca duplicados por telefone ou e-mail", () => {
    const r = parseCsv("nome;segmento;cidade;telefone;email\nA;construtora;itapema;(47) 99999-0000;a@x.com\nB;outro;Itajai;;A@X.com", [{ telefone: "", email: "" }]);
    expect(r.linhas[0]!.segmento).toBe("Construtora/Incorporadora");
    expect(r.linhas[1]!.cidade).toBe("Itajaí");
    expect(r.linhas[1]!.duplicado).toBe(true);
    expect(parseCsv("nome,segmento,cidade,telefone,email\nA,,,47999990000,", [{ telefone: "47 99999-0000", email: "" }]).linhas[0]!.duplicado).toBe(true);
  });
  it("resume o mês só com lançamentos do mês", () => {
    const l = [{ tipo: "receita", valor: 1000, data: "2026-12-01" }, { tipo: "despesa", valor: "250.5", data: "2026-12-10" }, { tipo: "receita", valor: 9, data: "2026-11-30" }];
    expect(resumoMes(l, "2026-12")).toEqual({ entradas: 1000, saidas: 250.5, saldo: 749.5 });
  });
  it("calcula custo de IA por milhão de tokens", () => {
    expect(custoIA(2_000_000, 500_000, 1.5, 6)).toBe(6);
  });
  it("formata telefone e data", () => {
    expect(waNumero("(47) 99795-3323")).toBe("5547997953323");
    expect(dataBR("2026-12-02")).toBe("02/12/2026");
  });
  it("mapeia colunas de planilha com sinônimos e preserva acentos", () => {
    const r = parseLinhas([["Razão Social", "Município", "WhatsApp", "E-mail", "Ramo"], ["Construções São José", "Balneario Camboriu", 47999990000, "Contato@SJ.com", "Administradora"]]);
    expect(r.erro).toBeNull();
    expect(r.linhas[0]).toMatchObject({ nome: "Construções São José", cidade: "Balneário Camboriú", telefone: "47999990000", email: "contato@sj.com", segmento: "Administradora" });
  });
});

describe("mensagemPadrao", () => {
  it("personaliza nome e cidade", () => {
    const m = mensagemPadrao({ nome: "Ana", cidade: "Itapema" });
    expect(m.startsWith("Olá, Ana! Tudo bem?\n\nAqui é da RENOVAR BR")).toBe(true);
    expect(m).toContain("atendendo Itapema e região.");
    expect(m.endsWith("trabalho:\nhttps://renovarbr.online")).toBe(true);
  });
  it("usa Porto Belo e região sem cidade", () => {
    expect(mensagemPadrao({ nome: "Ana", cidade: " " })).toContain("atendendo Porto Belo e região.");
  });
});

describe("apagarTodosContatos", () => {
  function fake() {
    const calls: { tabela: string; ids: string[] }[] = [];
    const db = { from: (t: "ia_contatos") => ({ delete: () => ({ in: async (_c: "id", ids: string[]) => { calls.push({ tabela: t, ids }); return { error: null, count: ids.length }; } }) }) };
    return { db, calls };
  }
  it("cancelar ou confirmação errada não apaga nada", async () => {
    const { db, calls } = fake();
    expect((await apagarTodosContatos(db, ["a", "b"], "")).ok).toBe(false);
    expect((await apagarTodosContatos(db, ["a", "b"], "apagar")).ok).toBe(false);
    expect(calls).toHaveLength(0);
  });
  it("confirmar apaga só os contatos de prospecção informados", async () => {
    const { db, calls } = fake();
    const r = await apagarTodosContatos(db, ["a", "b"], "APAGAR");
    expect(r).toEqual({ ok: true, removidos: 2 });
    expect(calls).toEqual([{ tabela: "ia_contatos", ids: ["a", "b"] }]);
  });
  it("em falha informa o erro", async () => {
    const db = { from: () => ({ delete: () => ({ in: async () => ({ error: { message: "x" }, count: null }) }) }) };
    expect(await apagarTodosContatos(db, ["a"], "APAGAR")).toEqual({ ok: false, removidos: 0, erro: "x" });
  });
});
