import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { Agent } from "undici";

function isPublicIpv4(address: string): boolean {
  const [a, b, c] = address.split(".").map(Number);
  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99))) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113)
  );
}

function isPublicIpv6(address: string): boolean {
  const normalized = new URL(`https://[${address}]/`).hostname.slice(1, -1);
  // Only global unicast; exclude transition, benchmarking, and documentation ranges.
  return (
    /^[23][0-9a-f]{3}:/.test(normalized) &&
    !/^2001:(?:[0-9a-f]{0,2}|1[0-9a-f]{2}|db8):/.test(normalized) &&
    !normalized.startsWith("2002:") &&
    !normalized.startsWith("3fff:")
  );
}

export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return isPublicIpv4(address);
  if (family === 6) return isPublicIpv6(address);
  return false;
}

export function parseRemoteUrl(value: string): URL {
  if (
    /[\s\\]/u.test(value) ||
    /\p{Cc}/u.test(value) ||
    !/^https:\/\//i.test(value)
  ) {
    throw new Error("Invalid HTTPS endpoint.");
  }
  const url = new URL(value);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    value.includes("#")
  ) {
    throw new Error("Use a public HTTPS URL without credentials or fragments.");
  }
  const hostname = url.hostname
    .replace(/^\[|\]$/g, "")
    .toLowerCase()
    .replace(/\.$/, "");
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    (isIP(hostname) && !isPublicAddress(hostname))
  ) {
    throw new Error("Private and local network addresses are not supported.");
  }
  return url;
}

async function publicAddresses(hostname: string) {
  const addresses = await lookup(hostname, { all: true, verbatim: true });
  if (
    !addresses.length ||
    addresses.some(({ address }) => !isPublicAddress(address))
  ) {
    throw new Error(
      "The server must resolve exclusively to public network addresses.",
    );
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
      publicAddresses(hostname)
        .then((addresses) => {
          if (options.all) callback(null, addresses);
          else callback(null, addresses[0].address, addresses[0].family);
        })
        .catch((error: Error) => callback(error, "", 4));
    },
    timeout: 10_000,
  },
});

export const safeRemoteFetch: typeof fetch = async (input, init) => {
  const request = new Request(input, init);
  parseRemoteUrl(request.url);
  const options: RequestInit & { dispatcher: Agent } = {
    dispatcher,
    redirect: "error",
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(30_000)]),
  };
  return fetch(request, options);
};
