import { Stack } from "expo-router";
import { Platform, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { useThemeColors } from "@/lib/theme";

const PARAGRAPHS = [
  "Sem conta, o aplicativo guarda apenas neste celular quais desafios você concluiu.",
  "Ao entrar com Google, guardamos o seu e-mail para identificar a conta e o progresso do jogo, para que você continue a investigação no site e no celular.",
  "Não usamos esses dados para publicidade nem os vendemos.",
  "Você pode apagar a conta e o progresso guardado nela a qualquer momento em Conta, na opção Excluir minha conta.",
];

export default function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 32, width: "100%", maxWidth: 640, alignSelf: "center" }}
    >
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Privacidade",
          headerShadowVisible: false,
          headerStyle: Platform.OS === "web" ? { backgroundColor: colors.background } : undefined,
        }}
      />
      {PARAGRAPHS.map((paragraph) => (
        <Text key={paragraph} className="mb-inset text-base leading-[24px] text-foreground">
          {paragraph}
        </Text>
      ))}
    </ScrollView>
  );
}
