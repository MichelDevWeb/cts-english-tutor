/**
 * What a tester types ("192.168.1.10") as an API origin ("http://192.168.1.10:8787").
 * Null when it is not an address. A plain host gets http and the port of `pnpm dev`.
 */
export function parseServerAddress(input: string): string | null {
  const text = input.trim().replace(/\/+$/, "");
  const match = /^(https?:\/\/)?([a-z0-9](?:[a-z0-9.-]*[a-z0-9])?)(:\d{1,5})?$/i.exec(text);
  if (!match) return null;
  const [, scheme = "http://", host, port] = match;
  return `${scheme.toLowerCase()}${host!.toLowerCase()}${port ?? (scheme.toLowerCase() === "https://" ? "" : ":8787")}`;
}
