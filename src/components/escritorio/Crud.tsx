import { useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export type Campo = {
  k: string; label: string;
  tipo?: "text" | "textarea" | "select" | "date" | "number" | "email" | "url";
  opcoes?: readonly { v: string; l: string }[] | readonly string[];
  obrig?: boolean; lista?: boolean; fmt?: (v: unknown, row: Row) => ReactNode;
};
export type Row = Record<string, unknown> & { id: string };
export const inp = "w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-hidden focus:border-primary";

const opts = (o: Campo["opcoes"]) => (o ?? []).map((x) => (typeof x === "string" ? { v: x, l: x } : x));

export function useTabela(tabela: string, ordem: string, asc = false) {
  return useQuery({
    queryKey: ["ia", tabela],
    queryFn: async () => {
      const { data, error } = await supabase.from(tabela as never).select("*").order(ordem, { ascending: asc });
      if (error) throw error;
      return (data ?? []) as unknown as Row[];
    },
  });
}

export function Crud(props: {
  tabela: string; ordem: string; titulo: string; campos: Campo[]; vazio: string;
  filtros?: { k: string; label: string; opcoes: readonly string[] }[];
  extraFiltro?: (r: Row) => boolean; acoes?: (r: Row) => ReactNode; topo?: ReactNode;
}) {
  const qc = useQueryClient();
  const { data = [], isLoading, error } = useTabela(props.tabela, props.ordem);
  const [busca, setBusca] = useState("");
  const [f, setF] = useState<Record<string, string>>({});
  const [form, setForm] = useState<Record<string, unknown> | null>(null);
  const [salvando, setSalvando] = useState(false);

  const lista = useMemo(() => {
    const b = busca.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    return data.filter((r) =>
      (!b || props.campos.some((c) => String(r[c.k] ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(b))) &&
      Object.entries(f).every(([k, v]) => !v || r[k] === v) && (props.extraFiltro?.(r) ?? true));
  }, [data, busca, f, props]);

  async function salvar() {
    if (!form) return;
    for (const c of props.campos) if (c.obrig && !String(form[c.k] ?? "").trim()) { toast.error(`Preencha: ${c.label}`); return; }
    const p: Record<string, unknown> = {};
    for (const c of props.campos) {
      const v = form[c.k];
      if (c.tipo === "number") p[c.k] = v === "" || v == null ? (c.obrig ? 0 : null) : Number(String(v).replace(",", "."));
      else if (c.tipo === "date" || c.k.endsWith("_id")) p[c.k] = v ? v : null;
      else p[c.k] = String(v ?? "").trim();
      if (c.tipo === "number" && p[c.k] != null && !Number.isFinite(p[c.k] as number)) { toast.error(`Valor inválido: ${c.label}`); return; }
    }
    setSalvando(true);
    const id = form["id"] as string | undefined;
    const q = id
      ? supabase.from(props.tabela as never).update({ ...p, updated_at: new Date().toISOString() } as never).eq("id", id)
      : supabase.from(props.tabela as never).insert(p as never);
    const { error } = await q;
    setSalvando(false);
    if (error) { toast.error(`Não foi possível salvar: ${error.message}`); return; }
    toast.success("Salvo");
    setForm(null);
    qc.invalidateQueries({ queryKey: ["ia"] });
  }

  async function excluir(r: Row) {
    if (!confirm("Excluir este registro? Essa ação não pode ser desfeita.")) return;
    const { error } = await supabase.from(props.tabela as never).delete().eq("id", r.id);
    if (error) { toast.error(`Não foi possível excluir: ${error.message}`); return; }
    toast.success("Excluído");
    qc.invalidateQueries({ queryKey: ["ia"] });
  }

  const cols = props.campos.filter((c) => c.lista);
  return (
    <section className="space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h2 className="truncate text-xl font-bold">{props.titulo}</h2>
        <button onClick={() => setForm({})} className="inline-flex shrink-0 items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">
          <Plus className="h-4 w-4" aria-hidden /> Novo
        </button>
      </div>
      {props.topo}
      <div className="grid gap-2 sm:grid-cols-[2fr_repeat(3,1fr)]">
        <input aria-label="Buscar" placeholder="Buscar…" value={busca} onChange={(e) => setBusca(e.target.value)} className={inp} />
        {props.filtros?.map((fl) => (
          <select key={fl.k} aria-label={fl.label} value={f[fl.k] ?? ""} onChange={(e) => setF({ ...f, [fl.k]: e.target.value })} className={inp}>
            <option value="">{fl.label}: todos</option>
            {fl.opcoes.map((o) => <option key={o}>{o}</option>)}
          </select>
        ))}
      </div>
      {isLoading ? <p className="py-8 text-center text-muted-foreground">Carregando…</p>
        : error ? <p className="py-8 text-center text-destructive">Erro ao carregar: {(error as Error).message}</p>
        : !lista.length ? <p className="rounded-lg border border-dashed border-border py-10 text-center text-muted-foreground">{data.length ? "Nenhum resultado para os filtros." : props.vazio}</p>
        : (
          <ul className="space-y-2">
            {lista.map((r) => (
              <li key={r.id} className="rounded-lg border border-border bg-card p-3">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                  <dl className="grid min-w-0 gap-x-4 gap-y-1 text-sm sm:grid-cols-3">
                    {cols.map((c) => (
                      <div key={c.k} className="min-w-0">
                        <dt className="text-xs text-muted-foreground">{c.label}</dt>
                        <dd className="truncate">{c.fmt ? c.fmt(r[c.k], r) : String(r[c.k] ?? "") || "—"}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                    {props.acoes?.(r)}
                    <button aria-label="Editar" onClick={() => setForm({ ...r })} className="rounded-md border border-border p-2 hover:border-primary"><Pencil className="h-4 w-4" /></button>
                    <button aria-label="Excluir" onClick={() => excluir(r)} className="rounded-md border border-border p-2 hover:border-destructive"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      {form && (
        <div role="dialog" aria-modal="true" aria-label={props.titulo} className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-xl border border-border bg-card p-5 sm:rounded-xl">
            <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center">
              <h3 className="truncate text-lg font-bold">{form["id"] ? "Editar" : "Novo"} — {props.titulo}</h3>
              <button aria-label="Fechar" onClick={() => setForm(null)}><X className="h-5 w-5" /></button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {props.campos.map((c) => {
                const v = form[c.k] == null ? "" : String(form[c.k]);
                const set = (x: string) => setForm({ ...form, [c.k]: x });
                return (
                  <label key={c.k} className={`text-sm ${c.tipo === "textarea" ? "sm:col-span-2" : ""}`}>
                    <span className="mb-1 block text-muted-foreground">{c.label}{c.obrig ? " *" : ""}</span>
                    {c.tipo === "textarea" ? <textarea rows={3} value={v} onChange={(e) => set(e.target.value)} className={inp} />
                      : c.tipo === "select" ? (
                        <select value={v} onChange={(e) => set(e.target.value)} className={inp}>
                          <option value="">—</option>
                          {opts(c.opcoes).map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
                        </select>
                      ) : <input type={c.tipo === "number" ? "text" : c.tipo ?? "text"} inputMode={c.tipo === "number" ? "decimal" : undefined} value={v} onChange={(e) => set(e.target.value)} className={inp} />}
                  </label>
                );
              })}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setForm(null)} className="rounded-md border border-border px-4 py-2 text-sm">Cancelar</button>
              <button disabled={salvando} onClick={salvar} className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60">{salvando ? "Salvando…" : "Salvar"}</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
