import Image from "next/image";

type LogoProps = { variant?: "mark" | "wordmark"; className?: string };

export default function Logo({
  variant = "mark",
  className = "",
  alt = "Kozar",
}: LogoProps & { alt?: string }) {
  if (variant === "wordmark") {
    return (
      <span
        className={`inline-flex items-center gap-2 font-semibold tracking-tight ${className}`}
      >
        <Image
          src="/Logo.svg"
          alt=""
          width={34}
          height={34}
          className="object-contain"
        />
        <span>
          kozar<span className="text-accent">.</span>
        </span>
      </span>
    );
  }
  return (
    <Image
      src="/Logo.svg"
      alt={alt}
      width={40}
      height={40}
      className={`object-contain ${className}`}
    />
  );
}
