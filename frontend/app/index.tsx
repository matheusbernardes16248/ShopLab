import { Redirect } from "expo-router";
import { useSession } from "@/src/session/SessionContext";

export default function Index() {
  const { consented } = useSession();
  if (!consented) return <Redirect href="/consent" />;
  return <Redirect href="/(tabs)" />;
}
