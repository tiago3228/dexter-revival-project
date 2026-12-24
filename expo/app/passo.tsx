import { Image } from "expo-image";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AudioClip } from "@/components/AudioClip";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useChapter } from "@/lib/chapters";
import { impact, success, tick } from "@/lib/haptics";
import { allSteps, checkAnswer, isOpen, missingFor, nextStep, type Chapter, type Step } from "@/lib/play";
import { markDone, useChapterProgress } from "@/lib/progress";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

type Line = Step["lines"][number];

function Lines({ lines }: { lines: Line[] }) {
  return (
    <View className="gap-item">
      {lines.map((line, index) => (
        <View key={`${index}-${line.speaker}`}>
          <Text className="text-sm text-primary">{line.speaker}</Text>
          <Text className="mt-inline text-base leading-[24px] text-foreground">{line.text}</Text>
        </View>
      ))}
    </View>
  );
}

function Reading({ step }: { step: Step }) {
  const [asked, setAsked] = useState<string[]>([]);
  const [clip, setClip] = useState<string | null>(null);
  const extra = step.choices.filter((choice) => asked.includes(choice.id)).flatMap((choice) => choice.lines);
  const open = step.choices.filter((choice) => !asked.includes(choice.id));
  return (
    <View className="gap-inset">
      {step.imageUrl ? (
        <View>
          <Image
            source={{ uri: step.imageUrl }}
            style={{ width: "100%", height: 220, borderRadius: 8 }}
            contentFit="contain"
            accessibilityLabel={step.imageCaption ?? step.title}
          />
          {step.imageCaption ? (
            <Text className="mt-stack text-sm text-muted-foreground">{step.imageCaption}</Text>
          ) : undefined}
        </View>
      ) : undefined}
      {step.audioUrl ? <AudioClip url={step.audioUrl} label={step.title} /> : undefined}
      {step.body ? <Text className="text-base leading-[26px] text-foreground">{step.body}</Text> : undefined}
      {step.lines.length > 0 ? <Lines lines={[...step.lines, ...extra]} /> : undefined}
      {clip ? <AudioClip key={clip} url={clip} label="Trecho da conversa" /> : undefined}
      {open.length > 0 ? (
        <View className="gap-stack">
          <Text className="text-sm text-muted-foreground">Perguntar mais (opcional)</Text>
          {open.map((choice) => (
            <Pressable
              key={choice.id}
              accessibilityRole="button"
              className="min-h-[48px] justify-center rounded-control bg-secondary px-inset py-item active:opacity-80"
              onPress={() => {
                tick();
                setAsked((current) => [...current, choice.id]);
                setClip(choice.audioUrl);
              }}
            >
              <Text className="text-base leading-[22px] text-foreground">{choice.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : undefined}
      {step.note ? <Text className="text-sm leading-[20px] text-muted-foreground">{step.note}</Text> : undefined}
    </View>
  );
}

function Question({
  step,
  solvedPick,
  solved,
  onSolved,
}: {
  step: Step;
  solved: boolean;
  solvedPick: string | undefined;
  onSolved: (pick?: string) => void;
}) {
  const colors = useThemeColors();
  const [wrong, setWrong] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [typed, setTyped] = useState("");
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState(false);
  const single = step.kind === "choice";

  const win = (pick?: string) => {
    success();
    onSolved(pick);
  };
  const lose = () => {
    impact();
    setFailed(true);
  };
  const tap = (id: string) => {
    if (solved) return;
    setFailed(false);
    if (single) {
      if (checkAnswer(step, id)) win(id);
      else if (!wrong.includes(id)) {
        impact();
        setWrong((current) => [...current, id]);
      }
      return;
    }
    tick();
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };
  const check = () => {
    if (step.kind === "text") return checkAnswer(step, typed) ? win() : lose();
    if (checkAnswer(step, selected)) return win();
    if (step.kind === "order") setSelected([]);
    lose();
  };

  return (
    <View>
      <Text className="text-base leading-[24px] text-foreground">{step.body}</Text>

      {step.kind === "text" ? (
        solved ? undefined : (
          <Input
            className="mt-inset"
            value={typed}
            onChangeText={(value) => {
              setTyped(value);
              setFailed(false);
            }}
            placeholder="Sua resposta"
            placeholderTextColor={colors.mutedForeground}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={check}
            accessibilityLabel="Sua resposta"
          />
        )
      ) : (
        <View className="mt-inset gap-item">
          {step.kind === "order" && !solved ? (
            <Text className="text-sm text-muted-foreground">
              Toque na ordem certa. O número mostra a posição escolhida.
            </Text>
          ) : undefined}
          {step.options.map((option) => {
            const position = selected.indexOf(option.id);
            const right = solved && (step.open ? option.id === solvedPick : step.answers.includes(option.id));
            const isWrong = wrong.includes(option.id);
            return (
              <Pressable
                key={option.id}
                accessibilityRole="button"
                accessibilityState={{ selected: right || position >= 0, disabled: isWrong }}
                className={cn(
                  "min-h-[56px] justify-center rounded-control border border-border px-inset py-item active:bg-secondary",
                  (right || position >= 0) && "border-primary bg-primary/15",
                  isWrong && "opacity-50",
                )}
                onPress={() => tap(option.id)}
              >
                <Text className="text-base leading-[22px] text-foreground">
                  {step.kind === "order" && position >= 0 ? `${position + 1}. ` : ""}
                  {option.label}
                </Text>
                {isWrong ? (
                  <Text className="mt-inline text-sm leading-[20px] text-destructive">
                    {option.feedback ?? "Os arquivos não sustentam esta resposta."}
                  </Text>
                ) : undefined}
              </Pressable>
            );
          })}
        </View>
      )}

      {!solved && failed ? (
        <Text className="mt-item text-sm leading-[20px] text-destructive">
          {step.kind === "text"
            ? "Não é isso que os arquivos registram. Releia e tente de novo."
            : "Ainda não fecha com os arquivos. Tente de novo."}
        </Text>
      ) : undefined}

      {!solved && !single ? (
        <Button
          className="mt-margin min-h-[52px]"
          disabled={step.kind === "text" ? typed.trim().length === 0 : selected.length === 0}
          onPress={check}
        >
          Conferir resposta
        </Button>
      ) : undefined}

      {!solved && step.hint ? (
        hint ? (
          <Text className="mt-margin text-sm leading-[20px] text-muted-foreground">Dica: {step.hint}</Text>
        ) : (
          <Button variant="ghost" className="mt-item" onPress={() => setHint(true)}>
            Ver uma dica
          </Button>
        )
      ) : undefined}
    </View>
  );
}

function Sources({ step, chapter, onOpen }: { step: Step; chapter: Chapter; onOpen: (id: string) => void }) {
  const steps = allSteps(chapter);
  const reads = step.requires.flatMap((id) => steps.find((item) => item.id === id && item.type === "read") ?? []);
  if (reads.length === 0) return undefined;
  return (
    <View className="mt-group">
      <Text className="text-sm text-muted-foreground">Arquivos desta pergunta — toque para reler</Text>
      <View className="mt-stack">
        {reads.map((item) => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            className="min-h-[44px] justify-center active:opacity-70"
            onPress={() => onOpen(item.id)}
          >
            <Text className="text-base leading-[22px] text-primary">{item.title}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function StepScreen() {
  const params = useLocalSearchParams<{ chapter: string; step: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { chapter, status } = useChapter(params.chapter);
  const { done, picks } = useChapterProgress(params.chapter);
  const step = chapter ? allSteps(chapter).find((item) => item.id === params.step) : undefined;

  const go = (id: string, replace = false) => {
    const target = { pathname: "/passo", params: { chapter: params.chapter, step: id } } as const;
    if (replace) router.replace(target);
    else router.push(target);
  };

  const body = () => {
    if (!chapter || !step) {
      return status === "loading" ? (
        <View className="gap-item">
          <View className="h-[30px] rounded-[6px] bg-muted" />
          <View className="h-[160px] rounded-control bg-muted" />
        </View>
      ) : (
        <View>
          <Text className="font-display text-[24px] leading-[32px] text-foreground">Arquivo não encontrado</Text>
          <Button className="mt-margin" onPress={() => router.back()}>
            Voltar
          </Button>
        </View>
      );
    }

    const isDone = done.has(step.id);
    if (!isDone && !isOpen(step, done)) {
      const missing = missingFor(step, chapter, done);
      return (
        <View>
          <Text className="font-display text-[24px] leading-[32px] text-foreground">{step.title}</Text>
          <Text className="mt-item text-base leading-[24px] text-foreground">
            Esta parte abre depois que você ler o que vem antes:
          </Text>
          <View className="mt-item gap-stack">
            {missing.map((item) => (
              <Button key={item.id} variant="tinted" onPress={() => go(item.id, true)}>
                {item.title}
              </Button>
            ))}
          </View>
        </View>
      );
    }

    const after = new Set([...done, step.id]);
    const next = nextStep(chapter, after, step.id);
    const forward = () => {
      if (!isDone) {
        tick();
        markDone(chapter.id, step.id);
      }
      if (next) go(next.id, true);
      else router.back();
    };
    const pick = picks[step.id];
    const picked = step.options.find((option) => option.id === pick);

    return (
      <View>
        {step.source ? <Text className="text-sm text-muted-foreground">{step.source}</Text> : undefined}
        <Text className="mt-stack font-display text-[24px] leading-[32px] text-foreground">{step.title}</Text>
        <View className="mt-inset">
          {step.type === "read" ? (
            <Reading key={step.id} step={step} />
          ) : (
            <Question
              key={step.id}
              step={step}
              solved={isDone}
              solvedPick={pick}
              onSolved={(value) => markDone(chapter.id, step.id, step.open ? value : undefined)}
            />
          )}
        </View>

        {step.type === "ask" && isDone ? (
          <Text className="mt-margin text-base leading-[24px] text-foreground">
            {step.open ? (picked?.feedback ?? "") : (step.success ?? "Resposta confirmada pelos arquivos.")}
          </Text>
        ) : undefined}

        {step.type === "read" || isDone ? (
          <Button className="mt-margin min-h-[52px]" onPress={forward}>
            {next
              ? next.type === "read"
                ? `Continuar: ${next.title}`
                : `Responder: ${next.title}`
              : "Voltar ao capítulo"}
          </Button>
        ) : undefined}

        {step.type === "ask" ? <Sources step={step} chapter={chapter} onOpen={(id) => go(id)} /> : undefined}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: step?.type === "ask" ? "Pergunta" : "Arquivo",
          headerBackTitle: "Voltar",
          headerShadowVisible: false,
          headerStyle: Platform.OS === "web" ? { backgroundColor: colors.background } : undefined,
        }}
      />
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          padding: 20,
          paddingBottom: insets.bottom + 32,
          width: "100%",
          maxWidth: 640,
          alignSelf: "center",
        }}
      >
        {body()}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
