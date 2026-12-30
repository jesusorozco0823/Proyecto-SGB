import Image from "next/image";
import { cn } from "@/lib/utils";

/** Logo SGB con variante de letras claras para el modo oscuro. */
export function BrandLogo({ className, sizes }: { className?: string; sizes: string }) {
  const shared = { alt: "SGB", width: 640, height: 475, sizes, loading: "eager" as const };
  return (
    <>
      <Image src="/brand/logo-sgb.webp" {...shared} className={cn("w-auto shrink-0 dark:hidden", className)} />
      <Image src="/brand/logo-sgb-oscuro.webp" {...shared} className={cn("hidden w-auto shrink-0 dark:block", className)} />
    </>
  );
}
