import { SymbolView } from "expo-symbols";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { AudioKit } from "@/lib/audio";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const clock = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

/** The recording that belongs to a file or a conversation. */
export function AudioClip({ url, label }: { url: string; label: string }) {
  if (!AudioKit) {
    return (
      <Text className="text-sm leading-[20px] text-muted-foreground">
        A gravação deste arquivo toca depois que o aplicativo for atualizado. O texto completo está abaixo.
      </Text>
    );
  }
  return <Player kit={AudioKit} url={url} label={label} />;
}

function Player({ kit, url, label }: { kit: NonNullable<typeof AudioKit>; url: string; label: string }) {
  const colors = useThemeColors();
  const player = kit.useAudioPlayer(url);
  const status = kit.useAudioPlayerStatus(player);
  const duration = status.duration || 0;
  const ended = duration > 0 && status.currentTime >= duration - 0.25;
  const fraction = duration > 0 ? Math.min(1, status.currentTime / duration) : 0;

  const toggle = () => {
    if (status.playing) {
      player.pause();
      return;
    }
    if (ended) void player.seekTo(0);
    player.play();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${status.playing ? "Pausar" : "Ouvir"}: ${label}`}
      className="min-h-[56px] flex-row items-center gap-item rounded-control bg-secondary px-inset py-item active:opacity-80"
      onPress={toggle}
    >
      <SymbolView
        {...symbolProps(status.playing ? "pause.fill" : "play.fill", {
          android: status.playing ? "pause" : "play_arrow",
        })}
        size={24}
        tintColor={colors.primary}
      />
      <View className="flex-1">
        <Text className="text-base text-foreground">{status.playing ? "Pausar gravação" : "Ouvir gravação"}</Text>
        <View className="mt-stack h-[3px] overflow-hidden rounded-full bg-border">
          <View className="h-[3px] bg-primary" style={{ width: `${fraction * 100}%` }} />
        </View>
      </View>
      <Text className="text-sm text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
        {duration > 0 ? `${clock(status.currentTime)} / ${clock(duration)}` : "—"}
      </Text>
    </Pressable>
  );
}
