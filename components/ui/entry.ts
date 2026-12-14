// Serializable Motion props for both Server and Client Components.
export function entry(delay = 0) {
  return {
    "data-entry": "",
    initial: { opacity: 0.55, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.36, delay, ease: [0.22, 1, 0.36, 1] as const },
  };
}

export function cardDelay(index: number) {
  return Math.min(index, 2) * 0.04;
}
