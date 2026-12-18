import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import * as WebBrowser from "expo-web-browser";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Slide } from "@/components/Slide";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { loadArchive, useArchive, type QuickCase } from "@/lib/archive";
import { useProgress } from "@/lib/progress";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const number = (index: number) => String(index + 1).padStart(2, "0");

export default function ArchiveScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const colors = useThemeColors();
  const { status, cases, files, siteUrl } = useArchive();
  const { completed, sync } = useProgress();

  const nextIndex = cases.findIndex((item) => !completed.includes(item.id));
  const next = nextIndex >= 0 ? cases[nextIndex] : undefined;
  const doneCount = cases.filter((item) => completed.includes(item.id)).length;
  const open = (id: string) => router.push({ pathname: "/desafio/[id]", params: { id } });

  const header = (
    <View>
      <View className="flex-row items-center justify-between pl-margin pr-stack">
        <Text className="text-sm uppercase tracking-[2px] text-muted-foreground">Arquivo de Painscreek</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Conta do investigador"
          className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:bg-secondary"
          onPress={() => router.push("/conta")}
        >
          <SymbolView {...symbolProps("person.circle")} size={26} tintColor={colors.foreground} />
        </Pressable>
      </View>

      <View className="px-margin pt-group">
        {status === "loading" && cases.length === 0 ? (
          <View className="gap-item">
            <View className="h-[14px] w-[140px] rounded-[4px] bg-muted" />
            <View className="h-[34px] rounded-[6px] bg-muted" />
            <View className="h-[34px] w-[220px] rounded-[6px] bg-muted" />
            <View className="h-[52px] rounded-control bg-muted" />
          </View>
        ) : next ? (
          <View>
            <Text className="text-sm text-primary">Próximo registro · Nº {number(nextIndex)}</Text>
            <Text className="mt-stack font-display text-[28px] leading-[36px] text-foreground">{next.title}</Text>
            <Text className="mt-item text-base leading-[22px] text-muted-foreground">{next.summary}</Text>
            <Button className="mt-margin min-h-[52px]" onPress={() => open(next.id)}>
              Abrir desafio
            </Button>
          </View>
        ) : cases.length > 0 ? (
          <View>
            <Text className="text-sm text-primary">Caixa completa</Text>
            <Text className="mt-stack font-display text-[28px] leading-[36px] text-foreground">
              Todas as lâminas arquivadas
            </Text>
            <Text className="mt-item text-base leading-[22px] text-muted-foreground">
              Você pode reabrir qualquer desafio abaixo ou seguir com os capítulos completos.
            </Text>
          </View>
        ) : (
          <View>
            <Text className="font-display text-[24px] leading-[32px] text-foreground">
              {status === "unavailable" ? "Arquivo indisponível nesta prévia" : "Não foi possível abrir o arquivo"}
            </Text>
            <Text className="mt-item text-base leading-[22px] text-muted-foreground">
              {status === "unavailable"
                ? "Os desafios aparecem aqui quando o aplicativo está ligado ao jogo."
                : "Confira a conexão e tente de novo."}
            </Text>
            {status === "error" ? (
              <Button className="mt-margin" onPress={() => void loadArchive()}>
                Tentar de novo
              </Button>
            ) : undefined}
          </View>
        )}
      </View>

      {cases.length > 0 ? (
        <View className="px-margin pt-pause">
          <View className="flex-row flex-wrap items-end gap-stack">
            {cases.map((item) => (
              <Slide key={item.id} done={completed.includes(item.id)} />
            ))}
          </View>
          <Text className="mt-item text-sm text-muted-foreground">
            {doneCount} de {cases.length} lâminas na caixa
          </Text>
          <Text className="mt-group font-display text-[20px] leading-[26px] text-foreground">Desafios</Text>
        </View>
      ) : undefined}
    </View>
  );

  const footer =
    files.length > 0 ? (
      <View className="pt-pause">
        <View className="px-margin">
          <Text className="font-display text-[20px] leading-[26px] text-foreground">Capítulos completos</Text>
          <Text className="mt-stack text-sm leading-[20px] text-muted-foreground">
            Abrem no site do jogo, com todos os diálogos e áudios.
          </Text>
        </View>
        <View className="mt-item">
          {files.map((file, index) => (
            <View key={file.id}>
              {index > 0 ? <View className="ml-margin h-hairline bg-border" /> : undefined}
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`${file.title}, abre no site`}
                className="min-h-[64px] flex-row items-center gap-item px-margin py-item active:bg-secondary"
                onPress={() => {
                  if (siteUrl) void WebBrowser.openBrowserAsync(siteUrl);
                }}
              >
                <View className="flex-1">
                  <Text className="text-sm text-muted-foreground">{file.index}</Text>
                  <Text className="mt-inline text-base text-foreground">{file.title}</Text>
                </View>
                <SymbolView {...symbolProps("safari")} size={20} tintColor={colors.mutedForeground} />
              </Pressable>
            </View>
          ))}
        </View>
        <Text className="px-margin pt-group text-sm leading-[20px] text-muted-foreground">
          {sync === "synced"
            ? "Progresso guardado na sua conta."
            : sync === "syncing"
              ? "Guardando o progresso na sua conta."
              : sync === "failed"
                ? "Sem conexão com a conta agora. O progresso continua salvo neste celular."
                : "Progresso salvo neste celular. Entre na conta para continuar também no site."}
        </Text>
      </View>
    ) : undefined;

  return (
    <FlatList<QuickCase>
      className="flex-1 bg-background"
      data={cases}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      ItemSeparatorComponent={() => <View className="ml-[60px] h-hairline bg-border" />}
      contentContainerStyle={{
        paddingTop: insets.top + 8,
        paddingBottom: insets.bottom + 32,
        width: "100%",
        maxWidth: 640,
        alignSelf: "center",
      }}
      renderItem={({ item, index }) => {
        const done = completed.includes(item.id);
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Desafio ${index + 1}: ${item.title}. ${done ? "Arquivado" : "Em aberto"}`}
            className="min-h-[72px] flex-row items-center gap-item px-margin py-item active:bg-secondary"
            onPress={() => open(item.id)}
          >
            <Text className="w-[28px] font-display text-base text-muted-foreground">{number(index)}</Text>
            <View className="flex-1">
              <Text className="text-base leading-[22px] text-foreground">{item.title}</Text>
              <Text className="mt-inline text-sm leading-[20px] text-muted-foreground" numberOfLines={2}>
                {item.summary}
              </Text>
            </View>
            <Slide done={done} />
          </Pressable>
        );
      }}
    />
  );
}
