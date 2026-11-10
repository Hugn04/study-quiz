const ENV = {
  APP_NAME: process.env.NEXT_PUBLIC_APP_NAME ?? "HugnQuiz",
  DOMAIN: process.env.NEXT_PUBLIC_DOMAIN ?? "",
  /** API Laravel chính (có dấu `/` ở cuối). */
  API_URL: process.env.NEXT_PUBLIC_API_URL ?? "",
  GOOGLE_CLIENT_ID: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "",
};

export default ENV;
