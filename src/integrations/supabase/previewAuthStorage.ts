/** Production-safe auth storage. The application does not depend on an editor broker. */
export function brokeredPreviewStorage(): Storage | undefined {
  return typeof window === "undefined" ? undefined : window.localStorage;
}
