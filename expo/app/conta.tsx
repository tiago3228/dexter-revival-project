import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SvgXml } from "react-native-svg";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { lovable, NativeSignInError } from "@/integrations/lovable";
import { deleteAccount } from "@/lib/api.gen";
import { syncProgress, useProgress } from "@/lib/progress";
import { signOut, useSession } from "@/lib/supabase-auth";
import { useThemeColors } from "@/lib/theme";

const GOOGLE_LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>`;

export default function AccountScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { session, loading } = useSession();
  const { sync } = useProgress();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleted, setDeleted] = useState(false);

  const signIn = async () => {
    setMessage("");
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google");
    setBusy(false);
    if (!result.error) return;
    if (result.error instanceof NativeSignInError && result.error.code === "cancelled") return;
    setMessage("Não foi possível entrar. Tente novamente.");
  };

  const remove = async () => {
    setBusy(true);
    setMessage("");
    try {
      await deleteAccount();
      await signOut();
      setDeleted(true);
    } catch {
      setMessage("Não foi possível excluir a conta agora. Tente novamente.");
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 32, width: "100%", maxWidth: 640, alignSelf: "center" }}
    >
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Conta",
          headerBackTitle: "Arquivo",
          headerShadowVisible: false,
          headerStyle: Platform.OS === "web" ? { backgroundColor: colors.background } : undefined,
        }}
      />
      <Text className="font-display text-[26px] leading-[34px] text-foreground">Conta do investigador</Text>

      {deleted ? (
        <Text className="mt-item text-base leading-[24px] text-foreground">
          Conta excluída. O progresso guardado nela foi apagado; o deste celular continua aqui.
        </Text>
      ) : loading ? (
        <View className="mt-margin h-[52px] rounded-control bg-muted" />
      ) : session ? (
        <View>
          <Text className="mt-item text-base leading-[24px] text-foreground">
            Conectado como {session.user.email ?? "investigador"}.
          </Text>
          <Text className="mt-stack text-sm leading-[20px] text-muted-foreground">
            {sync === "synced"
              ? "Os desafios concluídos aqui aparecem também no site."
              : sync === "syncing"
                ? "Guardando o progresso na conta."
                : sync === "failed"
                  ? "Não foi possível guardar o progresso agora. Ele continua salvo neste celular."
                  : "O progresso será guardado na conta em instantes."}
          </Text>
          <View className="mt-group gap-item">
            <Button disabled={busy} onPress={() => void syncProgress()}>
              Sincronizar agora
            </Button>
            <Button variant="ghost" disabled={busy} onPress={() => void signOut()}>
              Sair
            </Button>
          </View>
          {confirming ? (
            <View className="mt-group rounded-control border border-destructive p-inset">
              <Text className="text-base leading-[22px] text-foreground">
                Excluir a conta apaga o progresso guardado nela. Isso não pode ser desfeito.
              </Text>
              <View className="mt-item gap-stack">
                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  className="min-h-[44px] items-center justify-center rounded-control bg-destructive px-4 active:opacity-80"
                  onPress={() => void remove()}
                >
                  <Text className="font-semibold text-destructive-foreground">Excluir definitivamente</Text>
                </Pressable>
                <Button variant="ghost" disabled={busy} onPress={() => setConfirming(false)}>
                  Cancelar
                </Button>
              </View>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              className="mt-group min-h-[44px] justify-center active:opacity-70"
              onPress={() => setConfirming(true)}
            >
              <Text className="text-base text-destructive">Excluir minha conta</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <View>
          <Text className="mt-item text-base leading-[24px] text-muted-foreground">
            Entre para guardar os desafios concluídos e continuar a mesma investigação no site. Sem conta, o
            progresso fica só neste celular.
          </Text>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            className="mt-group min-h-[48px] flex-row items-center justify-center gap-[10px] rounded-control border border-[#8E918F] bg-[#131314] px-[12px] active:opacity-80"
            onPress={() => void signIn()}
          >
            <View accessible={false}>
              <SvgXml xml={GOOGLE_LOGO} width={18} height={18} />
            </View>
            <Text className="text-[14px] font-medium leading-[20px] text-[#E3E3E3]">Continuar com Google</Text>
          </Pressable>
        </View>
      )}

      {message ? <Text className="mt-margin text-sm text-destructive">{message}</Text> : undefined}

      <Pressable
        accessibilityRole="link"
        className="mt-pause min-h-[44px] justify-center active:opacity-70"
        onPress={() => router.push("/privacidade")}
      >
        <Text className="text-sm text-muted-foreground underline">Privacidade</Text>
      </Pressable>
    </ScrollView>
  );
}
