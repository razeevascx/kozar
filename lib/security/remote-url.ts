import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { Agent } from "undici";

export function isPublicAddress(address: string): boolean {
  if (isIP(address) === 4) {
    const [a, b, c] = address.split(".").map(Number);
    return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99))) ||
      (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
      (a === 203 && b === 0 && c === 113));
  }
  if (isIP(address) === 6) {
    const normalized = address.toLowerCase();
    // Only global unicast; exclude transition, benchmarking, and documentation ranges.
    return /^[23][0-9a-f]{3}:/.test(normalized) &&
      !/^2001:(?:0{0,3}[0-2]:|0?db8:|0?10:|0?20:)/.test(normalized) &&
      !normalized.startsWith("2002:") && !normalized.startsWith("3fff:");
  }
  return false;
}

export function parseRemoteUrl(value: string): URL {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.hash) {
    throw new Error("Use a public HTTPS URL without credentials or fragments.");
  }
  const hostname = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local") ||
    hostname.endsWith(".internal") || (isIP(hostname) && !isPublicAddress(hostname))) {
    throw new Error("Private and local network addresses are not supported.");
  }
  return url;
}

async function publicAddresses(hostname: string) {
  const addresses = await lookup(hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) {
    throw new Error("The server must resolve exclusively to public network addresses.");
  }
  return addresses;
}

export async function assertPublicHttpsUrl(value: string): Promise<URL> {
  const url = parseRemoteUrl(value);
  await publicAddresses(url.hostname.replace(/^\[|\]$/g, ""));
  return url;
}

// Validate during socket resolution, not just before fetch, to prevent DNS rebinding.
const dispatcher = new Agent({
  connect: {
    lookup(hostname, options, callback) {
      publicAddresses(hostname).then((addresses) => {
        if (options.all) callback(null, addresses);
        else callback(null, addresses[0].address, addresses[0].family);
      }).catch((error: Error) => callback(error, "", 4));
    },
    timeout: 10_000,
  },
});

export const safeRemoteFetch: typeof fetch = async (input, init) => {
  const request = new Request(input, init);
  parseRemoteUrl(request.url);
  const options: RequestInit & { dispatcher: Agent } = {
    dispatcher, redirect: "error",
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(30_000)]),
  };
  return fetch(request, options);
};
