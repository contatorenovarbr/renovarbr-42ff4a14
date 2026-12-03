import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { Logo } from "@/components/Logo";
import { PortalAcesso } from "@/components/PortalObra";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/cliente")({
  head: () => ({ meta: [
    { title: "Área do cliente — Renovar BR" },
    { name: "description", content: "Acesso reservado ao acompanhamento do seu empreendimento na Renovar BR." },
    { property: "og:title", content: "Área do cliente — Renovar BR" },
    { property: "og:description", content: "Acesso reservado ao seu empreendimento." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: Cliente,
});

function Cliente() {
  return <main className="mx-auto min-h-screen max-w-3xl px-5 py-10 md:py-16">
    <Button asChild variant="ghost" className="mb-10"><Link to="/"><ArrowLeft aria-hidden />Voltar ao site</Link></Button>
    <Logo className="max-w-full [&_img]:max-w-full [&_img]:object-contain" />
    <div className="mt-10 mb-8 border-b border-border pb-8">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary"><LockKeyhole className="h-4 w-4" aria-hidden />Acesso reservado</p>
      <h1 className="mt-3 font-display text-3xl font-black uppercase md:text-4xl">Área do cliente</h1>
    </div>
    <PortalAcesso />
  </main>;
}