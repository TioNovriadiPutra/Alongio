const appJson = require("./app.json");

const appEnv = (
  process.env.APP_ENV ??
  process.env.EAS_BUILD_PROFILE ??
  "development"
).toLowerCase();
const isProd = appEnv === "prod" || appEnv === "production";

export default {
  ...appJson,
  expo: {
    ...appJson.expo,
    name: isProd ? "Alongio" : "Alongio (Dev)",
    android: {
      ...appJson.expo.android,
      package: isProd ? "id.alongio.app" : "com.tio_novriadi.alongiov1",
      googleServicesFile:
        process.env.GOOGLE_SERVICES_JSON ?? "./google-services.json",
    },
  },
};
