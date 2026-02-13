import { ExpoConfig, ConfigContext } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => {
  return {
    ...config,
    name: config.name || "BA Fahrschule",
    slug: config.slug || "ba-fahrschule",
    extra: {
      ...config.extra,
      apiUrl:
        process.env.EXPO_PUBLIC_API_URL || config.extra?.apiUrl || "http://localhost:8000/api/v1",
    },
  };
};
