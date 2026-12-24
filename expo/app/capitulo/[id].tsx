import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect } from "react";
import { Platform, Pressable, SectionList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { loadChapter, useChapter } from "@/lib/chapters";
import { allSteps, isOpen, missingFor, nextStep, type Step } from "@/lib/play";
import { openedChapter, useChapterProgress } from "@/lib/progress";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const KIND_LABEL: Record<string, string> = {
  story: "História",
  document: "Arquivo",
  testimony: "Depoimento",
  dialogue: "Conversa",
};

export default function ChapterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { chapter, status } = useChapter(id);
  const { done } = useChapterProgress(id);

  useEffect(() => {
    openedChapter(id);
  }, [id]);

  const screen = (
    <Stack.Screen
      options={{
        headerShown: true,
        title: "Capítulo",
        headerBackTitle: "Arquivo",
        headerShadowVisible: false,
        headerStyle: Platform.OS === "web" ? { backgroundColor: colors.background } : undefined,
      }}
    />
  );
  const padding = { paddingBottom: insets.bottom + 32, width: "100%", maxWidth: 640, alignSelf: "center" } as const;

  if (!chapter) {
    return (
      <View className="flex-1 bg-background px-margin pt-margin">
        {screen}
        {status === "loading" ? (
          <View className="gap-item">
            <View className="h-[30px] rounded-[6px] bg-muted" />
            <View className="h-[52px] rounded-control bg-muted" />
            <View className="h-[64px] rounded-control bg-muted" />
            <View className="h-[64px] rounded-control bg-muted" />
          </View>
        ) : (
          <View>
            <Text className="font-display text-[24px] leading-[32px] text-foreground">
              Não foi possível abrir este capítulo
            </Text>
            <Text className="mt-item text-base leading-[22px] text-muted-foreground">
              Confira a conexão e tente de novo.
            </Text>
            <Button className="mt-margin" onPress={() => void loadChapter(id)}>
              Tentar de novo
            </Button>
          </View>
        )}
      </View>
    );
  }

  const steps = allSteps(chapter);
  const total = steps.length;
  const doneCount = steps.filter((step) => done.has(step.id)).length;
  const next = nextStep(chapter, done);
  const open = (step: Step) =>
    router.push({ pathname: "/passo", params: { chapter: chapter.id, step: step.id } });

  const header = (
    <View className="px-margin pt-item">
      <Text className="text-sm text-primary">{chapter.index}</Text>
      <Text className="mt-stack font-display text-[28px] leading-[36px] text-foreground">{chapter.title}</Text>
      <Text className="mt-item text-sm text-muted-foreground">
        {doneCount} de {total} passos · leia os arquivos, depois responda
      </Text>
      {next ? (
        <Button className="mt-margin min-h-[52px]" onPress={() => open(next)}>
          {doneCount === 0
            ? "Começar pela história"
            : next.type === "read"
              ? `Ler: ${next.title}`
              : `Responder: ${next.title}`}
        </Button>
      ) : (
        <Text className="mt-margin text-base leading-[22px] text-foreground">
          Capítulo encerrado. Todos os arquivos continuam abertos para releitura.
        </Text>
      )}
    </View>
  );

  return (
    <SectionList
      className="flex-1 bg-background"
      sections={chapter.stages.map((stage) => ({ stage, data: stage.steps }))}
      keyExtractor={(item) => item.id}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={header}
      contentContainerStyle={padding}
      renderSectionHeader={({ section }) => (
        <View className="px-margin pb-stack pt-group">
          <Text className="font-display text-[20px] leading-[26px] text-foreground">{section.stage.title}</Text>
          {section.stage.subtitle ? (
            <Text className="mt-inline text-sm text-muted-foreground">{section.stage.subtitle}</Text>
          ) : undefined}
          {section.stage.description ? (
            <Text className="mt-stack text-sm leading-[20px] text-muted-foreground">{section.stage.description}</Text>
          ) : undefined}
        </View>
      )}
      ItemSeparatorComponent={() => <View className="ml-[60px] h-hairline bg-border" />}
      renderItem={({ item }) => {
        const isDone = done.has(item.id);
        const unlocked = isOpen(item, done);
        const missing = unlocked ? undefined : missingFor(item, chapter, done)[0];
        const label = item.type === "ask" ? "Pergunta" : (KIND_LABEL[item.kind] ?? "Arquivo");
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${label}: ${item.title}. ${isDone ? "Concluído" : unlocked ? "Aberto" : "Fechado"}`}
            className={cn(
              "min-h-[64px] flex-row items-center gap-item px-margin py-item active:bg-secondary",
              !unlocked && "opacity-60",
            )}
            onPress={() => open(unlocked ? item : (missing ?? item))}
          >
            <View className="w-[28px] items-center">
              <SymbolView
                {...symbolProps(
                  !unlocked ? "lock" : item.type === "ask" ? "questionmark.circle" : "doc.text",
                )}
                size={22}
                tintColor={isDone ? colors.mutedForeground : unlocked ? colors.primary : colors.mutedForeground}
              />
            </View>
            <View className="flex-1">
              <Text className="text-sm text-muted-foreground">{label}</Text>
              <Text className="mt-inline text-base leading-[22px] text-foreground">{item.title}</Text>
              {missing ? (
                <Text className="mt-inline text-sm leading-[20px] text-muted-foreground">
                  Abre depois de: {missing.title}
                </Text>
              ) : undefined}
            </View>
            {isDone ? (
              <SymbolView
                {...symbolProps("checkmark", { android: "check" })}
                size={18}
                tintColor={colors.mutedForeground}
              />
            ) : undefined}
          </Pressable>
        );
      }}
    />
  );
}
