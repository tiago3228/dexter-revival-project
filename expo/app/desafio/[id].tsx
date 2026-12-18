import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Slide } from "@/components/Slide";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { drafts, useArchive } from "@/lib/archive";
import { impact, success, tick } from "@/lib/haptics";
import { markCompleted, useProgress } from "@/lib/progress";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

export default function ChallengeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { cases, status } = useArchive();
  const { completed } = useProgress();
  const quickCase = cases.find((item) => item.id === id);

  const [stepIndex, setStepIndex] = useState(() => drafts[id] ?? 0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [finished, setFinished] = useState(false);

  const screen = (
    <Stack.Screen
      options={{
        headerShown: true,
        title: "Desafio",
        headerBackTitle: "Arquivo",
        headerShadowVisible: false,
        headerStyle: Platform.OS === "web" ? { backgroundColor: colors.background } : undefined,
      }}
    />
  );
  const padding = { padding: 20, paddingBottom: insets.bottom + 32, width: "100%", maxWidth: 640, alignSelf: "center" } as const;

  if (!quickCase) {
    return (
      <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={padding}>
        {screen}
        {status === "loading" ? (
          <View className="gap-item">
            <View className="h-[30px] rounded-[6px] bg-muted" />
            <View className="h-[120px] rounded-control bg-muted" />
          </View>
        ) : (
          <View>
            <Text className="font-display text-[24px] leading-[32px] text-foreground">Desafio não encontrado</Text>
            <Button className="mt-margin" onPress={() => router.back()}>
              Voltar ao arquivo
            </Button>
          </View>
        )}
      </ScrollView>
    );
  }

  if (finished) {
    const doneCount = cases.filter((item) => completed.includes(item.id)).length;
    const next = cases.find((item) => !completed.includes(item.id));
    return (
      <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={padding}>
        {screen}
        <View className="items-center pt-pause">
          <Slide done large />
          <Text className="mt-group text-center font-display text-[30px] leading-[38px] text-foreground">
            Lâmina arquivada
          </Text>
          <Text className="mt-item text-center text-base leading-[22px] text-muted-foreground">
            {quickCase.title}
          </Text>
          <Text className="mt-stack text-center text-sm text-muted-foreground">
            {doneCount} de {cases.length} na caixa
          </Text>
        </View>
        <View className="gap-item pt-pause">
          {next ? (
            <Button className="min-h-[52px]" onPress={() => router.replace({ pathname: "/desafio/[id]", params: { id: next.id } })}>
              Próximo desafio
            </Button>
          ) : undefined}
          <Button variant="ghost" onPress={() => router.back()}>
            Voltar ao arquivo
          </Button>
        </View>
        <Text className="pt-pause text-center font-display text-sm tracking-[4px] text-muted-foreground">
          DEXTER · THE GAME
        </Text>
      </ScrollView>
    );
  }

  const step = quickCase.steps[Math.min(stepIndex, quickCase.steps.length - 1)];
  if (!step) return <View className="flex-1 bg-background">{screen}</View>;
  const last = stepIndex >= quickCase.steps.length - 1;

  const choose = (optionId: string) => {
    if (solved) return;
    if (optionId === step.answer) {
      tick();
      setSolved(true);
    } else if (!wrong.includes(optionId)) {
      impact();
      setWrong((current) => [...current, optionId]);
    }
  };

  const advance = () => {
    if (last) {
      delete drafts[quickCase.id];
      markCompleted(quickCase.id);
      success();
      setFinished(true);
      return;
    }
    drafts[quickCase.id] = stepIndex + 1;
    setStepIndex(stepIndex + 1);
    setWrong([]);
    setSolved(false);
  };

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={padding}>
      {screen}
      {quickCase.sourceReference ? (
        <Text className="text-sm text-muted-foreground">{quickCase.sourceReference}</Text>
      ) : undefined}
      <Text className="mt-stack font-display text-[24px] leading-[32px] text-foreground">{quickCase.title}</Text>
      {quickCase.briefing ? (
        <Text className="mt-item text-base leading-[24px] text-foreground">{quickCase.briefing}</Text>
      ) : undefined}
      {quickCase.objective && stepIndex === 0 ? (
        <Text className="mt-item text-sm leading-[20px] text-muted-foreground">{quickCase.objective}</Text>
      ) : undefined}

      <Text className="mt-group text-sm text-primary">
        Passo {stepIndex + 1} de {quickCase.steps.length}
      </Text>
      <Text className="mt-stack text-lg font-semibold leading-[26px] text-foreground">{step.question}</Text>

      <View className="mt-inset gap-item">
        {step.options.map((option) => {
          const isRight = solved && option.id === step.answer;
          const isWrong = wrong.includes(option.id);
          return (
            <Pressable
              key={option.id}
              accessibilityRole="button"
              accessibilityState={{ selected: isRight, disabled: isWrong }}
              className={cn(
                "min-h-[56px] justify-center rounded-control border border-border px-inset py-item active:bg-secondary",
                isRight && "border-primary bg-primary/15",
                isWrong && "opacity-50",
              )}
              onPress={() => choose(option.id)}
            >
              <Text className="text-base leading-[22px] text-foreground">{option.label}</Text>
              {isWrong ? (
                <Text className="mt-inline text-sm text-destructive">O registro não sustenta esta resposta.</Text>
              ) : undefined}
            </Pressable>
          );
        })}
      </View>

      {solved ? (
        <View className="mt-margin">
          <Text className="text-base leading-[24px] text-foreground">{step.explanation}</Text>
          <Button className="mt-margin min-h-[52px]" onPress={advance}>
            {last ? "Arquivar lâmina" : "Continuar"}
          </Button>
        </View>
      ) : undefined}
    </ScrollView>
  );
}
