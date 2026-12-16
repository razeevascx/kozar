#!/usr/bin/env node
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const { platform, arch } = process;
if (
  !["darwin", "linux", "win32"].includes(platform) ||
  !["x64", "arm64"].includes(arch)
) {
  console.error(`Kozar does not support ${platform}/${arch}.`);
  process.exit(1);
}

const executable = platform === "win32" ? "kozar.exe" : "kozar";
const binary = fileURLToPath(
  new URL(`./native/${platform}-${arch}/${executable}`, import.meta.url),
);
const child = spawn(binary, process.argv.slice(2), { stdio: "inherit" });

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.once(signal, () => child.kill(signal));
}
child.on("error", (error) => {
  console.error(`Failed to start Kozar: ${error.message}`);
  process.exitCode = 1;
});
child.on("exit", (code, signal) => {
  if (signal) {
    process.removeAllListeners(signal);
    process.kill(process.pid, signal);
  } else {
    process.exitCode = code;
  }
});
