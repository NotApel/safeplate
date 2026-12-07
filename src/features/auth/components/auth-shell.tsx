import Link from "next/link";
import type { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-muted/40">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="SafePlate home">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ShieldCheck className="size-5" aria-hidden />
          </span>
          <span className="text-xl font-bold tracking-tight">SafePlate</span>
        </Link>
        <p className="text-sm text-muted-foreground">Guidance only — always check the package.</p>
      </header>

      <main className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-10 px-6 pb-16 lg:grid-cols-2">
        <section className="hidden flex-col gap-6 lg:flex" aria-hidden>
          <h2 className="text-3xl font-bold leading-tight tracking-tight">
            Eat with confidence.
          </h2>
          <p className="max-w-md text-lg text-muted-foreground">
            Scan any ingredient label and understand what it means for your
            body — before it reaches your plate.
          </p>
          <ul className="flex flex-col gap-4">
            {[
              {
                title: "Personal allergen checks",
                body: "Your profile flags hidden derivatives like whey, casein, and arachis oil.",
              },
              {
                title: "Facility trace warnings",
                body: "“May contain” and shared-equipment advisories surface before you buy.",
              },
              {
                title: "Private by design",
                body: "Your health profile stays in your account and is never shared with brands.",
              },
            ].map((item) => (
              <li key={item.title} className="flex gap-3">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <ShieldCheck className="size-3.5" aria-hidden />
                </span>
                <div>
                  <p className="font-medium">{item.title}</p>
                  <p className="text-sm text-muted-foreground">{item.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <Card className="mx-auto w-full max-w-md border-0 p-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-2xl">{title}</CardTitle>
            <CardDescription>{subtitle}</CardDescription>
          </CardHeader>
          <CardContent>{children}</CardContent>
        </Card>
      </main>
    </div>
  );
}
