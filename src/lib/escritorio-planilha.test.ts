import { describe, it, expect } from "vitest";
import * as XLSX from "xlsx";
import { parseLinhas } from "./escritorio";

function ler(buf: ArrayBuffer) {
  const wb = XLSX.read(buf, { type: "array" });
  return wb.SheetNames.map((n) => ({ n, l: XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[n]!, { header: 1, raw: false, defval: "" }) }));
}

describe("importação de planilha", () => {
  for (const bookType of ["xlsx", "biff8"] as const) {
    it(`lê ${bookType === "biff8" ? ".xls" : ".xlsx"} com várias abas, acentos e duplicados`, () => {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["Resumo"], ["x"]]), "Resumo");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
        ["Empresa", "Segmento", "Cidade", "Telefone", "E-mail"],
        ["Incorporação Açaí Ltda", "Construtora", "Itajaí", "(47) 98888-1111", "a@b.com"],
        ["Outra", "Engenharia", "Camboriú", "47988881111", ""],
      ]), "Contatos");
      const abas = ler(XLSX.write(wb, { type: "array", bookType }));
      expect(abas.map((a) => a.n)).toEqual(["Resumo", "Contatos"]);
      expect(parseLinhas(abas[0]!.l).erro).toBeTruthy();
      const r = parseLinhas(abas[1]!.l);
      expect(r.linhas[0]).toMatchObject({ nome: "Incorporação Açaí Ltda", cidade: "Itajaí", telefone: "(47) 98888-1111", segmento: "Construtora/Incorporadora" });
      expect(r.linhas[1]!.duplicado).toBe(true);
    });
  }
});
