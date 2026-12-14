export function appAnchor(name: string) {
  return "app-" + name.toLowerCase().replaceAll(" ", "-");
}
