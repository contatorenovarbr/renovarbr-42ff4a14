CREATE TABLE public.ia_contatos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL DEFAULT '',
  segmento text NOT NULL DEFAULT 'Outro',
  cidade text NOT NULL DEFAULT '',
  telefone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Novo',
  ultima_interacao date,
  proximo_contato date,
  observacoes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.ia_lancamentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo text NOT NULL DEFAULT 'despesa',
  descricao text NOT NULL DEFAULT '',
  categoria text NOT NULL DEFAULT '',
  valor numeric(14,2) NOT NULL DEFAULT 0,
  data date NOT NULL DEFAULT current_date,
  empreendimento_id uuid REFERENCES public.empreendimentos(id) ON DELETE SET NULL,
  observacao text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.ia_conteudos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  canal text NOT NULL DEFAULT 'Instagram',
  formato text NOT NULL DEFAULT '',
  tema text NOT NULL DEFAULT '',
  legenda text NOT NULL DEFAULT '',
  hashtags text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Ideia',
  data_prevista date,
  link text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.ia_afiliados (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL DEFAULT '',
  categoria text NOT NULL DEFAULT '',
  url text NOT NULL DEFAULT '',
  comissao numeric(6,2),
  status text NOT NULL DEFAULT 'Ideia',
  observacoes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ia_lancamentos_data_idx ON public.ia_lancamentos(data);
CREATE INDEX ia_lancamentos_emp_idx ON public.ia_lancamentos(empreendimento_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ia_contatos, public.ia_lancamentos, public.ia_conteudos, public.ia_afiliados TO authenticated;
GRANT ALL ON public.ia_contatos, public.ia_lancamentos, public.ia_conteudos, public.ia_afiliados TO service_role;
ALTER TABLE public.ia_contatos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ia_lancamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ia_conteudos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ia_afiliados ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin all ia_contatos" ON public.ia_contatos FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "admin all ia_lancamentos" ON public.ia_lancamentos FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "admin all ia_conteudos" ON public.ia_conteudos FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "admin all ia_afiliados" ON public.ia_afiliados FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));