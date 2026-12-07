import Image from "next/image";

export function BrandMark({
  size = "md",
  className,
}: {
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const dimensions = { sm: 28, md: 36, lg: 48 }[size];
  const text = { sm: "text-lg", md: "text-xl", lg: "text-2xl" }[size];

  return (
    <span className={`flex items-center gap-2.5 ${className ?? ""}`}>
      <Image
        src="/logo.svg"
        alt=""
        width={dimensions}
        height={dimensions}
        priority={size === "lg"}
        className="shrink-0"
      />
      <span className={`${text} font-bold tracking-tight text-foreground`}>
        SafePlate
      </span>
    </span>
  );
}
