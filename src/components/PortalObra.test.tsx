import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ obra: vi.fn(), unidade: vi.fn() }));
vi.mock("@/lib/portal.functions", () => ({ acessarObra: mocks.obra, acessarUnidade: mocks.unidade }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
import { PortalAcesso } from "./PortalObra";

const projeto = { id: "11111111-1111-4111-8111-111111111111", obra: { titulo: "Edifício Dona Yolanda", cidade: "Itapema", endereco: "Rua 267", status: "Em andamento", etapa: "Acabamento", prazo: null, ficha: "Informação reservada ao cliente", atualizacoes: "", fotos: [], unidades: [] } };
afterEach(cleanup);
beforeEach(() => vi.clearAllMocks());
function preencher() {
  fireEvent.change(screen.getByLabelText("Nome ou código do empreendimento"), { target: { value: "Edifício Dona Yolanda" } });
  fireEvent.change(screen.getByLabelText("Senha do empreendimento"), { target: { value: "senha-existente" } });
  fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
}
describe("Área do cliente", () => {
  it("não consulta ou exibe obras antes de o cliente enviar suas credenciais", () => {
    render(<PortalAcesso />);
    expect(mocks.obra).not.toHaveBeenCalled();
    expect(screen.queryByText(projeto.obra.titulo)).toBeNull();
    expect(screen.queryByText(projeto.obra.ficha)).toBeNull();
  });
  it("abre somente o empreendimento verificado e limpa a área ao sair", async () => {
    mocks.obra.mockResolvedValue(projeto);
    render(<PortalAcesso />);
    preencher();
    await screen.findByRole("heading", { name: projeto.obra.titulo });
    expect(mocks.obra).toHaveBeenCalledWith({ data: { empreendimento: "Edifício Dona Yolanda", senha: "senha-existente" } });
    expect(screen.getByText(projeto.obra.ficha)).toBeTruthy();
    expect(screen.queryByText("Nossas obras")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Sair" }));
    expect(screen.queryByText(projeto.obra.ficha)).toBeNull();
    expect(screen.getByLabelText("Senha do empreendimento")).toHaveValue("");
  });
  it("não mostra dados após uma senha incorreta", async () => {
    mocks.obra.mockResolvedValue({ erro: "senha" });
    render(<PortalAcesso />);
    preencher();
    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
    expect(screen.queryByRole("heading", { name: projeto.obra.titulo })).toBeNull();
    expect(screen.queryByText(projeto.obra.ficha)).toBeNull();
    expect(mocks.unidade).not.toHaveBeenCalled();
  });
});