import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

// The player is native code: a phone whose app was installed before it was added does not have it yet.
export const AudioKit: typeof import("expo-audio") | null =
  Platform.OS === "web" || requireOptionalNativeModule("ExpoAudio") ? require("expo-audio") : null;
