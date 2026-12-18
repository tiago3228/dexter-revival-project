import { View } from "react-native";

import { cn } from "@/lib/utils";

// The app's mark: a glass blood slide. An archived dossier carries the drop.
export function Slide({ done, large, className }: { done: boolean; large?: boolean; className?: string }) {
  return (
    <View
      accessible={false}
      className={cn(
        "items-center justify-center border-hairline border-foreground/40 bg-foreground/10",
        large ? "h-[132px] w-[48px] rounded-[10px]" : "h-[36px] w-[14px] rounded-[3px]",
        className,
      )}
    >
      {done ? (
        <View className={cn("rounded-full bg-primary", large ? "h-[26px] w-[26px]" : "h-[8px] w-[8px]")} />
      ) : undefined}
    </View>
  );
}
