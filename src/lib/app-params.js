const isBrowser = typeof window !== "undefined";

const isClearAccessTokenRequested = () =>
  isBrowser && new URLSearchParams(window.location.search).get("clear_access_token") === "true";

const clearStoredAccessToken = () => {
  window.localStorage.removeItem("medicapp_local_auth_v1");
  window.localStorage.removeItem("token");
};

export function getAppParams() {
  if (isClearAccessTokenRequested()) clearStoredAccessToken();
  return {
    appId: "medicapp-local",
    token: isBrowser ? window.localStorage.getItem("medicapp_local_auth_v1") : null,
    functionsVersion: "local",
    appBaseUrl: isBrowser ? window.location.origin : "",
  };
}
