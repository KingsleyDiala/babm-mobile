module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
    plugins: [
      [
        "module-resolver",
        {
          root: ["./"],
          alias: {
            "@": "./src",
            "@/components": "./src/components",
            "@/hooks": "./src/hooks",
            "@/api": "./src/api",
            "@/store": "./src/store",
            "@/services": "./src/services",
            "@/types": "./src/types",
            "@/utils": "./src/utils",
            "@/theme": "./src/theme",
            "@/i18n": "./src/i18n",
          },
        },
      ],
      "react-native-reanimated/plugin",
    ],
  };
};
