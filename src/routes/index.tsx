import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, MessageCircle, PaintRoller, Layers, Brush, Building2, Wrench, Store, MapPin, Check, UserCheck } from "lucide-react";
import hero from "@/assets/hero.jpg";
import { Logo } from "@/components/Logo";
import { HeroArte } from "@/components/HeroArte";
import { cidadesAtendidas } from "@/data/cidades";
import { Reveal } from "@/components/Reveal";
import { Button } from "@/components/ui/button";

const WA = "https://wa.me/5547997953323?text=Ol%C3%A1%2C%20quero%20solicitar%20um%20or%C3%A7amento";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Renovar BR | Pintura e Acabamento em SC" },
      { name: "description", content: "Pintura interna e externa, fachadas, texturas e manutenção predial em Porto Belo, Itapema, Balneário Camboriú, Camboriú e Itajaí. Solicite seu orçamento." },
      { property: "og:title", content: "Renovar BR | Pintura e Acabamento em SC" },
      { property: "og:description", content: "Pintura, reforma e acabamento para construtoras, condomínios, residências e comércios no litoral de SC." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const services = [
  { icon: PaintRoller, t: "Pintura interna e externa", d: "Ambientes residenciais e comerciais com acabamento uniforme e limpo." },
  { icon: Layers, t: "Preparação de superfícies e massa corrida", d: "Correção, lixamento e nivelamento para um resultado duradouro." },
  { icon: Brush, t: "Texturas", d: "Aplicação de texturas decorativas e funcionais em paredes e fachadas." },
  { icon: Building2, t: "Pintura e revitalização de fachadas", d: "Renovação da imagem do edifício com proteção contra o clima litorâneo." },
  { icon: Wrench, t: "Manutenção e revitalização predial", d: "Planos de manutenção para condomínios e administradoras." },
  { icon: Store, t: "Acabamento comercial e residencial", d: "Entrega final caprichada para obras, lojas, escritórios e casas." },
];

const steps = [
  { t: "Avaliação do local", d: "Visitamos a obra para entender o escopo, as superfícies e as condições." },
  { t: "Orçamento claro", d: "Proposta detalhada, com etapas, materiais e prazos definidos." },
  { t: "Preparação", d: "Proteção do ambiente e tratamento correto das superfícies." },
  { t: "Execução", d: "Aplicação técnica, com organização e limpeza durante o serviço." },
  { t: "Revisão final", d: "Conferência ponto a ponto antes da entrega." },
];

const areas = cidadesAtendidas;
const audiences = ["Construtoras", "Engenheiros", "Arquitetos", "Administradoras de condomínios", "Residências", "Comércios"];

function WhatsButton({ className = "" }: { className?: string }) {
  return (
    <Button asChild variant="outline" className={`h-auto px-6 py-4 font-semibold ${className}`}><Link to="/cliente">
      <UserCheck className="h-5 w-5" aria-hidden /> Já sou cliente
    </Link></Button>
  );
}
function QuoteButton({ className = "" }: { className?: string }) {
  return (
    <Button asChild className={`group h-auto px-7 py-4 font-bold ${className}`}><a href={WA} target="_blank" rel="noopener noreferrer" aria-label="Solicitar orçamento pelo WhatsApp (abre em nova aba)">
      Solicitar orçamento <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" aria-hidden />
    </a></Button>
  );
}

function Index() {
  return (
    <>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">Pular para o conteúdo</a>


      <main id="conteudo">
        {/* HERO */}
        <section id="topo" className="relative isolate overflow-hidden pt-24 pb-20 md:pt-32 md:pb-28">
          <img src={hero} alt="" width={1600} height={1008} className="absolute inset-0 -z-20 h-full w-full object-cover opacity-[0.12] grayscale" />
          <div className="absolute inset-0 -z-10 bg-linear-to-b from-background/40 via-background/80 to-background" aria-hidden />
          <div className="mx-auto flex max-w-5xl flex-col items-center px-5 text-center">
            <HeroArte />
            <p className="mt-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.3em] text-silver">
              <span className="h-px w-8 bg-primary" aria-hidden /> Litoral de Santa Catarina <span className="h-px w-8 bg-primary" aria-hidden />
            </p>
            <h1 className="mt-6 max-w-4xl text-4xl font-black uppercase leading-[0.95] sm:text-5xl md:text-7xl">
              Pintura e acabamento <span className="text-primary">de alto padrão</span> para sua obra.
            </h1>
            <p className="mt-6 max-w-xl text-base text-muted-foreground md:text-lg">
              Pintura, reforma e acabamento para construtoras, condomínios, residências e comércios em Porto Belo, Itapema, Balneário Camboriú, Camboriú e Itajaí.
            </p>
            <div className="mt-10 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <QuoteButton /><WhatsButton />
            </div>
          </div>
        </section>

        {/* AUDIENCE */}
        <section aria-label="Para quem atendemos" className="section-trace relative overflow-hidden border-y border-border bg-surface">
          <ul className="mx-auto flex max-w-7xl flex-wrap justify-center gap-x-10 gap-y-4 px-5 py-8 text-xs font-semibold uppercase tracking-wider text-silver md:text-sm">
            {audiences.map((a, i) => <li key={a}><Reveal delay={i * 65}><span className="flex items-center gap-3"><span className="h-1 w-1 bg-primary" aria-hidden />{a}</span></Reveal></li>)}
          </ul>
        </section>

        {/* SERVICES */}
        <section id="servicos" className="architectural-section relative overflow-hidden border-b border-border">
          <div className="mx-auto max-w-7xl px-5 py-24 md:py-32">
          <Reveal className="grid gap-6 md:grid-cols-2 md:items-end">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-primary">Serviços</p>
              <h2 className="mt-3 text-4xl font-black uppercase md:text-6xl">O que fazemos</h2>
            </div>
            <p className="text-muted-foreground md:text-right">Soluções completas de pintura e acabamento, do preparo da superfície à entrega final.</p>
          </Reveal>
          <ul className="mt-14 grid sm:grid-cols-2 lg:grid-cols-3">
            {services.map(({ icon: Icon, t, d }, i) => (
              <li key={t} className="service-cell group relative border-b border-border transition-colors duration-500 hover:bg-surface motion-reduce:transition-none">
                <Reveal delay={(i % 3) * 100} className="h-full p-7 md:p-9">
                <div className="flex items-center justify-between">
                  <Icon className="motion-icon h-9 w-9 text-primary" aria-hidden />
                  <span className="font-display text-sm text-muted-foreground">0{i + 1}</span>
                </div>
                <h3 className="mt-8 text-xl font-bold">{t}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{d}</p>
                </Reveal>
              </li>
            ))}
          </ul>
          </div>
        </section>

        {/* PROCESS */}
        <section id="processo" className="relative overflow-hidden bg-surface">
          <div className="mx-auto max-w-7xl px-5 py-24 md:py-32">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <Reveal>
              <p className="text-sm font-bold uppercase tracking-widest text-primary">Processo</p>
              <h2 className="mt-3 text-4xl font-black uppercase md:text-6xl">Como trabalhamos</h2>

            </Reveal>
            <ol className="process-line relative">
              {steps.map((s, i) => (
                <li key={s.t} className="group relative border-b border-border">
                  <Reveal delay={i * 60} className="flex gap-5 py-7 md:gap-8">
                  <span className="step-number w-14 shrink-0 font-display text-4xl font-black text-primary">{String(i + 1).padStart(2, "0")}</span>
                  <div className="min-w-0 transition-transform duration-500 group-hover:translate-x-1 motion-reduce:transform-none">
                    <h3 className="text-xl font-bold">{s.t}</h3>
                    <p className="mt-2 text-muted-foreground">{s.d}</p>
                  </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
          </div>
        </section>

        {/* AREAS */}
        <section id="areas" className="bg-paper py-24 text-paper-foreground md:py-32">
          <div className="mx-auto max-w-7xl px-5">
            <Reveal>
            <p className="text-sm font-bold uppercase tracking-widest text-primary">Áreas atendidas</p>
            <h2 className="mt-3 text-4xl font-black uppercase md:text-6xl">Onde atendemos</h2>
            </Reveal>
            <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {areas.map((a, i) => (
                <li key={a} className="city-cell group min-w-0 border-t border-paper-foreground/20">
                  <Reveal delay={i * 90} className="flex h-full flex-col gap-6 px-2 py-7">
                  <div className="flex items-center justify-between"><MapPin className="motion-icon h-7 w-7 shrink-0 text-primary" aria-hidden /><span className="text-xs text-paper-foreground/50">SC / 0{i + 1}</span></div>
                  <span className="break-words font-display text-xl font-bold">{a}</span>
                  </Reveal>
                </li>
              ))}
            </ul>
            <Reveal delay={200}><p className="mt-6 text-sm opacity-70">Santa Catarina — consulte disponibilidade para outras cidades.</p></Reveal>
          </div>
        </section>

        {/* CTA */}
        <section aria-labelledby="cta" className="section-trace relative overflow-hidden bg-primary text-primary-foreground">
          <Reveal className="mx-auto max-w-7xl px-5 py-24 md:py-32">
            <h2 id="cta" className="max-w-3xl text-4xl font-black uppercase leading-none md:text-6xl">Tem uma obra para pintar ou revitalizar?</h2>
            <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-2 font-semibold">
              {["Visita técnica", "Proposta detalhada", "Atendimento pelo WhatsApp"].map((x) => (
                <li key={x} className="flex items-center gap-2"><Check className="motion-icon h-5 w-5" aria-hidden />{x}</li>
              ))}
            </ul>
            <Button asChild variant="secondary" className="group mt-10 h-auto bg-background px-7 py-4 font-bold text-foreground hover:bg-surface"><a href={WA} target="_blank" rel="noopener noreferrer" aria-label="Solicitar orçamento pelo WhatsApp (abre em nova aba)">
              Solicitar orçamento <ArrowRight className="h-5 w-5" aria-hidden />
            </a></Button>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 md:flex-row md:items-center md:justify-between">
          <div>
            <Logo />
            <p className="mt-1 text-sm text-muted-foreground">Pintura, reforma e acabamento · Porto Belo · Itapema · Balneário Camboriú · Camboriú · Itajaí — SC</p>
          </div>
          <a href={WA} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-semibold text-accent hover:underline">
            <MessageCircle className="h-5 w-5" aria-hidden /> (47) 99795-3323
          </a>
        </div>
        <p className="pb-8 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} Renovar BR</p>
      </footer>

      <a href={WA} target="_blank" rel="noopener noreferrer" aria-label="Conversar no WhatsApp (abre em nova aba)"
        className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-whatsapp text-primary-foreground shadow-lg transition hover:scale-105">
        <MessageCircle className="h-7 w-7" aria-hidden />
      </a>
    </>
  );
}
