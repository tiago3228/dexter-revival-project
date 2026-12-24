import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import * as WebBrowser from "expo-web-browser";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Slide } from "@/components/Slide";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { listCaseFiles } from "@/lib/api.gen";
import { loadChapters, useChapters } from "@/lib/chapters";
import { countDone, type ChapterSummary } from "@/lib/play";
import { useProgress } from "@/lib/progress";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

export default function ArchiveScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const colors = useThemeColors();
  const { status, summaries } = useChapters();
  const { chapters, last, sync } = useProgress();

  const doneOf = (item: ChapterSummary) => countDone(item.stepIds, new Set(chapters[item.id]?.done ?? []));
  const finished = (item: ChapterSummary) => doneOf(item) >= item.stepIds.length;
  const current =
    summaries.find((item) => item.id === last && !finished(item)) ?? summaries.find((item) => !finished(item));
  const started = current ? doneOf(current) > 0 : false;
  const open = (id: string) => router.push({ pathname: "/capitulo/[id]", params: { id } });

  const openSite = async () => {
    try {
      const { siteUrl } = await listCaseFiles();
      await WebBrowser.openBrowserAsync(siteUrl);
    } catch {
      // The site link needs a connection; the app itself keeps working.
    }
  };

  const header = (
    <View>
      <View className="flex-row items-center justify-between pl-margin pr-stack">
        <Text className="text-sm uppercase tracking-[2px] text-muted-foreground">Dexter · The Game</Text>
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
        {status === "loading" && summaries.length === 0 ? (
          <View className="gap-item">
            <View className="h-[14px] w-[140px] rounded-[4px] bg-muted" />
            <View className="h-[34px] rounded-[6px] bg-muted" />
            <View className="h-[52px] rounded-control bg-muted" />
          </View>
        ) : current ? (
          <View>
            <Text className="text-sm text-primary">{current.index}</Text>
            <Text className="mt-stack font-display text-[28px] leading-[36px] text-foreground">{current.title}</Text>
            <Text className="mt-item text-base leading-[22px] text-muted-foreground">{current.detail}</Text>
            <Button className="mt-margin min-h-[52px]" onPress={() => open(current.id)}>
              {started ? "Continuar a investigação" : "Começar pela história"}
            </Button>
          </View>
        ) : summaries.length > 0 ? (
          <View>
            <Text className="text-sm text-primary">Arquivo completo</Text>
            <Text className="mt-stack font-display text-[28px] leading-[36px] text-foreground">
              Todos os capítulos encerrados
            </Text>
            <Text className="mt-item text-base leading-[22px] text-muted-foreground">
              Você pode reabrir qualquer capítulo abaixo e reler os arquivos.
            </Text>
          </View>
        ) : (
          <View>
            <Text className="font-display text-[24px] leading-[32px] text-foreground">
              {status === "unavailable" ? "Arquivo indisponível agora" : "Não foi possível abrir o arquivo"}
            </Text>
            <Text className="mt-item text-base leading-[22px] text-muted-foreground">
              {status === "unavailable"
                ? "Os capítulos aparecem aqui quando o aplicativo está ligado ao jogo."
                : "Confira a conexão e tente de novo."}
            </Text>
            {status === "error" ? (
              <Button className="mt-margin" onPress={() => void loadChapters()}>
                Tentar de novo
              </Button>
            ) : undefined}
          </View>
        )}
      </View>

      {summaries.length > 0 ? (
        <Text className="px-margin pb-item pt-pause font-display text-[20px] leading-[26px] text-foreground">
          Capítulos
        </Text>
      ) : undefined}
    </View>
  );

  const footer =
    summaries.length > 0 ? (
      <View className="px-margin pt-group">
        <Text className="text-sm leading-[20px] text-muted-foreground">
          {sync === "synced"
            ? "Progresso guardado na sua conta."
            : sync === "syncing"
              ? "Guardando o progresso na sua conta."
              : sync === "failed"
                ? "Sem conexão com a conta agora. O progresso continua salvo neste celular."
                : "Progresso salvo neste celular. Entre na conta para guardá-lo."}
        </Text>
        <Button variant="ghost" className="mt-item self-start px-0" onPress={() => void openSite()}>
          Abrir a versão do site
        </Button>
      </View>
    ) : undefined;

  return (
    <FlatList<ChapterSummary>
      className="flex-1 bg-background"
      data={summaries}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      ItemSeparatorComponent={() => <View className="ml-margin h-hairline bg-border" />}
      contentContainerStyle={{
        paddingTop: insets.top + 8,
        paddingBottom: insets.bottom + 32,
        width: "100%",
        maxWidth: 640,
        alignSelf: "center",
      }}
      renderItem={({ item }) => {
        const done = doneOf(item);
        const total = item.stepIds.length;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.index}: ${item.title}. ${done} de ${total} passos`}
            className="min-h-[72px] flex-row items-center gap-item px-margin py-item active:bg-secondary"
            onPress={() => open(item.id)}
          >
            <View className="flex-1">
              <Text className="text-sm text-muted-foreground">{item.index}</Text>
              <Text className="mt-inline text-base leading-[22px] text-foreground">{item.title}</Text>
              <Text className="mt-inline text-sm text-muted-foreground">
                {done === 0 ? "Não iniciado" : done >= total ? "Encerrado" : `${done} de ${total} passos`}
              </Text>
            </View>
            <Slide done={done >= total} />
          </Pressable>
        );
      }}
    />
  );
}
