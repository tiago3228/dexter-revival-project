import { createFileRoute, Link } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { syncCloudSaves } from "@/lib/cloudSave";

export const Route = createFileRoute("/conta")({
  head: () => ({
    meta: [
      { title: "Conta do investigador | Dexter — The Game" },
      {
        name: "description",
        content:
          "Entre para guardar seu progresso e continuar a investigação no site e no aplicativo para celular.",
      },
      { property: "og:title", content: "Conta do investigador | Dexter — The Game" },
      {
        property: "og:description",
        content: "Guarde seu progresso e continue a investigação no site e no celular.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AccountPage,
});

function GoogleLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AccountPage() {
  const [email, setEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleted, setDeleted] = useState(false);

  useEffect(() => {
    const apply = (session: { user: { id: string; email?: string } } | null) => {
      setUserId(session?.user.id ?? null);
      setEmail(session?.user.email ?? null);
      setReady(true);
    };
    void supabase.auth.getSession().then(({ data }) => apply(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => apply(session));
    return () => data.subscription.unsubscribe();
  }, []);

  const signIn = async (provider: "google" | "lovable") => {
    setMessage("");
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/conta`,
    });
    if (result.error) setMessage("Não foi possível entrar. Tente novamente.");
  };

  const syncNow = async () => {
    if (!userId) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await syncCloudSaves(userId);
      setMessage(
        result.pulled + result.pushed === 0
          ? "Tudo em dia: nenhum registro novo para copiar."
          : `Progresso sincronizado: ${result.pushed} enviado(s), ${result.pulled} recebido(s).`,
      );
    } catch {
      setMessage("Não foi possível sincronizar agora. Seu progresso neste aparelho continua salvo.");
    } finally {
      setBusy(false);
    }
  };

  const deleteAccount = async () => {
    setBusy(true);
    setMessage("");
    try {
      const { data } = await supabase.auth.getSession();
      const response = await fetch("/api/public/account", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` },
      });
      if (!response.ok) throw new Error("delete failed");
      await supabase.auth.signOut();
      setDeleted(true);
    } catch {
      setMessage("Não foi possível excluir a conta agora. Tente novamente.");
    } finally {
      setBusy(false);
      setConfirmDelete(false);
    }
  };

  return (
    <main className="min-h-screen bg-background px-5 py-10 text-foreground">
      <div className="mx-auto max-w-md">
        <Link to="/" className="font-mono text-xs uppercase tracking-widest text-primary">
          ← Voltar ao jogo
        </Link>
        <h1 className="mt-6 font-display text-3xl">Conta do investigador</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Entre para guardar seu progresso e continuar a mesma investigação no site e no aplicativo
          para celular. Sem conta, o progresso fica só neste aparelho.
        </p>

        {deleted ? (
          <p className="mt-8 border border-border p-4 text-sm" role="status">
            Conta excluída. O progresso guardado na conta foi apagado; o deste aparelho continua aqui.
          </p>
        ) : !ready ? (
          <div className="mt-8 h-24 animate-pulse bg-muted" />
        ) : userId ? (
          <section className="mt-8 space-y-4">
            <p className="border border-border p-4 text-sm">
              Conectado como <strong>{email ?? "investigador"}</strong>. O progresso é copiado
              automaticamente enquanto você joga.
            </p>
            <Button className="w-full" disabled={busy} onClick={() => void syncNow()}>
              Sincronizar agora
            </Button>
            <Button
              variant="outline"
              className="w-full"
              disabled={busy}
              onClick={() => void supabase.auth.signOut()}
            >
              Sair
            </Button>
            {confirmDelete ? (
              <div className="border border-destructive/60 p-4">
                <p className="text-sm">
                  Excluir a conta apaga o progresso guardado nela. Isso não pode ser desfeito.
                </p>
                <div className="mt-3 flex gap-3">
                  <Button variant="destructive" disabled={busy} onClick={() => void deleteAccount()}>
                    Excluir definitivamente
                  </Button>
                  <Button variant="outline" disabled={busy} onClick={() => setConfirmDelete(false)}>
                    Cancelar
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="text-sm text-muted-foreground underline underline-offset-4"
                onClick={() => setConfirmDelete(true)}
              >
                Excluir minha conta
              </button>
            )}
          </section>
        ) : (
          <section className="mt-8 space-y-3">
            <Button
              type="button"
              className="h-11 w-full gap-[10px] border border-[#8E918F] bg-[#131314] px-3 text-sm font-medium text-[#E3E3E3] hover:bg-[#1f1f20]"
              onClick={() => void signIn("google")}
            >
              <GoogleLogo />
              Continuar com Google
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full"
              onClick={() => void signIn("lovable")}
            >
              <LovableMark className="size-[18px]" />
              Continuar com Lovable
            </Button>
          </section>
        )}

        {message && (
          <p className="mt-5 text-sm text-muted-foreground" role="status">
            {message}
          </p>
        )}
      </div>
    </main>
  );
}
