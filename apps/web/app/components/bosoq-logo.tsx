import Image from "next/image";

export function BosoqLogo({
  className = "bosoq-logo",
  height = 26,
}: {
  className?: string;
  height?: number;
}) {
  const width = Math.round((height * 448) / 92);
  return (
    <Image
      src="/bosoq-logo.svg"
      alt="BOSOQ"
      width={width}
      height={height}
      style={{ width: `${width}px`, height: `${height}px` }}
      className={className}
      priority
      unoptimized
    />
  );
}
