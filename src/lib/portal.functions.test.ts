import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), select: vi.fn(), ilike: vi.fn(), limit: vi.fn(), signed: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({ inputValidator: (validate: (d: unknown) => unknown) => ({ handler: (handler: (args: { data: unknown }) => unknown) => (args: { data: unknown }) => handler({ data: validate(args.data) }) }) }),
}));
vi.mock("@tanstack/react-start/server", () => ({ getRequestHeader: () => "127.0.0.1" }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {
  from: () => ({ select: mocks.select }), rpc: mocks.rpc,
  storage: { from: () => ({ createSignedUrls: mocks.signed }) },
} }));

import { acessarObra } from "./portal.functions";

const id = "11111111-1111-4111-8111-111111111111";
const obra = { titulo: "Edifício Dona Yolanda", cidade: "Itapema", endereco: "Rua 267", status: "Em andamento", etapa: "Acabamento", prazo: null, ficha: "Ficha privada", atualizacoes: "", fotos: ["obras/privada.jpg"], unidades: [] };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.select.mockReturnValue({ ilike: mocks.ilike });
  mocks.ilike.mockReturnValue({ limit: mocks.limit });
  mocks.limit.mockResolvedValue({ data: [{ id }], error: null });
  mocks.signed.mockResolvedValue({ data: [{ signedUrl: "https://example.com/foto-assinada" }] });
});

describe("Acesso reservado do empreendimento", () => {
  it("usa o nome exato e a mesma senha no verificador existente, sem listar outras obras", async () => {
    mocks.rpc.mockResolvedValue({ data: obra, error: null });
    const r = await acessarObra({ data: { empreendimento: " Edifício Dona Yolanda ", senha: "senha-do-cliente" } });
    expect(mocks.select).toHaveBeenCalledWith("id");
    expect(mocks.ilike).toHaveBeenCalledWith("titulo", "Edifício Dona Yolanda");
    expect(mocks.rpc).toHaveBeenCalledWith("portal_obra", { _id: id, _senha: "senha-do-cliente", _ip: "127.0.0.1" });
    expect(r).toEqual({ id, obra: { ...obra, fotos: ["https://example.com/foto-assinada"] } });
    expect(mocks.signed).toHaveBeenCalledWith(["obras/privada.jpg"], 600);
  });
  it("senha incorreta não retorna obra nem assina fotos", async () => {
    mocks.rpc.mockResolvedValue({ data: { erro: "senha" }, error: null });
    expect(await acessarObra({ data: { empreendimento: "Edifício Dona Yolanda", senha: "errada" } })).toEqual({ erro: "senha" });
    expect(mocks.signed).not.toHaveBeenCalled();
  });
  it("preserva o bloqueio por tentativas", async () => {
    mocks.rpc.mockResolvedValue({ data: { erro: "bloqueado" }, error: null });
    expect(await acessarObra({ data: { id, senha: "errada" } })).toEqual({ erro: "bloqueado" });
    expect(mocks.signed).not.toHaveBeenCalled();
  });
  it("nomes ambíguos ou desconhecidos não liberam um empreendimento arbitrário", async () => {
    mocks.limit.mockResolvedValue({ data: [{ id }, { id: "22222222-2222-4222-8222-222222222222" }], error: null });
    mocks.rpc.mockResolvedValue({ data: { erro: "senha" }, error: null });
    expect(await acessarObra({ data: { empreendimento: "Repetido", senha: "senha" } })).toEqual({ erro: "senha" });
    expect(mocks.rpc).toHaveBeenCalledWith("portal_obra", expect.objectContaining({ _id: "00000000-0000-0000-0000-000000000000" }));
    expect(mocks.signed).not.toHaveBeenCalled();
  });
  it("código do empreendimento preserva o acesso direto sem pesquisa por nome", async () => {
    mocks.rpc.mockResolvedValue({ data: obra, error: null });
    await acessarObra({ data: { empreendimento: id, senha: "senha" } });
    expect(mocks.select).not.toHaveBeenCalled();
    expect(mocks.rpc).toHaveBeenCalledWith("portal_obra", expect.objectContaining({ _id: id }));
  });
  it("escapa curingas para que o nome nunca vire uma pesquisa por todas as obras", async () => {
    mocks.rpc.mockResolvedValue({ data: { erro: "senha" }, error: null });
    await acessarObra({ data: { empreendimento: "%_", senha: "senha" } });
    expect(mocks.ilike).toHaveBeenCalledWith("titulo", "\\%\\_");
  });
});