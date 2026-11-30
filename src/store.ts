import AsyncStorage from "@react-native-async-storage/async-storage";

const ONBOARDED_KEY = "pausepay.onboarded.v1";

export async function isOnboarded(): Promise<boolean> {
  const value = await AsyncStorage.getItem(ONBOARDED_KEY);
  return value === "1";
}

export async function setOnboarded(done: boolean): Promise<void> {
  await AsyncStorage.setItem(ONBOARDED_KEY, done ? "1" : "0");
}
