import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  Ban,
  BookOpen,
  Camera,
  CheckCircle2,
  MessageSquare,
  ScanLine,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "SafePlate — Eat with confidence",
  description:
    "Scan any ingredient label and understand what it means for your body — before it reaches your plate.",
};

function BrandMark({ size = "sm" }: { size?: "sm" | "lg" }) {
  const box = size === "lg" ? "size-12" : "size-10";
  const icon = size === "lg" ? "h-6 w-6" : "h-5 w-5";
  const text = size === "lg" ? "text-2xl" : "text-xl";
  return (
    <span className="flex items-center gap-2.5">
      <span
        className={`flex ${box} items-center justify-center rounded-xl bg-primary text-primary-foreground`}
      >
        <ShieldCheck className={icon} aria-hidden="true" />
      </span>
      <span className={`${text} font-bold tracking-tight text-foreground`}>
        SafePlate
      </span>
    </span>
  );
}

const HOW_IT_WORKS = [
  {
    icon: Camera,
    step: "1",
    title: "Scan any label",
    body: "Point your camera at an ingredient list, upload a photo, or paste the text. On-device OCR reads it instantly.",
  },
  {
    icon: BookOpen,
    step: "2",
    title: "Check against your profile",
    body: "SafePlate matches every ingredient against your personal allergens — including hidden derivatives like whey and arachis oil.",
  },
  {
    icon: ShieldCheck,
    step: "3",
    title: "Get a clear verdict",
    body: "A deterministic SAFE, CAUTION, or AVOID result with matched ingredients highlighted right in the label text.",
  },
];

const FEATURES = [
  {
    icon: ScanLine,
    title: "Personal allergen checks",
    body: "Your profile flags hidden derivatives like whey, casein, and arachis oil — names you'd never recognize as allergens.",
  },
  {
    icon: AlertTriangle,
    title: "Trace & facility warnings",
    body: "\u201CMay contain\u201D and shared-equipment advisories surface before you buy, so cross-contact never slips past you.",
  },
  {
    icon: ShieldCheck,
    title: "Safety-first OCR",
    body: "A blurry or incomplete photo never returns a false SAFE — unreadable labels come back as UNABLE TO VERIFY, every time.",
  },
  {
    icon: MessageSquare,
    title: "AI assistant",
    body: "Ask follow-up questions about any ingredient or scan verdict. The AI explains — but it can never override the safety result.",
  },
];

const VERDICT_PILLS = [
  {
    icon: Ban,
    label: "AVOID",
    classes: "bg-status-avoid-bg text-status-avoid",
  },
  {
    icon: AlertTriangle,
    label: "CAUTION",
    classes: "bg-status-caution-bg text-status-caution",
  },
  {
    icon: CheckCircle2,
    label: "SAFE",
    classes: "bg-status-safe-bg text-status-safe",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-muted/40">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-card">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" aria-label="SafePlate home">
            <BrandMark />
          </Link>
          <nav className="flex items-center gap-3" aria-label="Account">
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center justify-center rounded-md px-4 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/80"
            >
              Get started
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:py-24">
          <div className="flex flex-col gap-6">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1.5 text-sm font-medium text-primary">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              AI-assisted allergen safety
            </span>
            <h1 className="font-heading text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">
              Eat with confidence.
            </h1>
            <p className="max-w-lg text-lg leading-relaxed text-muted-foreground">
              Scan any ingredient label and understand what it means for your
              body — before it reaches your plate.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/signup"
                className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-primary px-6 text-base font-semibold text-primary-foreground shadow-sm hover:bg-primary/80"
              >
                Get started — it&apos;s free
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-border bg-card px-6 text-base font-medium text-foreground hover:bg-muted"
              >
                Sign in
              </Link>
            </div>
            <p className="text-sm text-muted-foreground">
              Guidance only — always check the package and consult your
              clinician.
            </p>
          </div>

          {/* Mock scan result preview */}
          <Card className="shadow-md">
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <ScanLine className="h-4 w-4 text-primary" aria-hidden="true" />
                  Scan Result
                </span>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold bg-status-avoid-bg text-status-avoid"
                >
                  <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                  AVOID
                </span>
              </CardTitle>
              <CardDescription>
                Point. Scan. Know. — a deterministic check, every time.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="rounded-xl border border-input bg-background px-4 py-3 font-mono text-sm leading-relaxed text-foreground">
                Ingredients: whole grain oats, cane sugar,{" "}
                <mark className="rounded bg-status-avoid-bg px-0.5 font-semibold text-status-avoid">
                  peanut butter
                </mark>
                , sea salt. May contain traces of{" "}
                <mark className="rounded bg-status-caution-bg px-0.5 font-semibold text-status-caution">
                  tree nuts
                </mark>
                .
              </p>
              <ul className="space-y-2">
                {VERDICT_PILLS.map((pill) => {
                  const PillIcon = pill.icon;
                  return (
                    <li
                      key={pill.label}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3"
                    >
                      <span className="text-sm font-medium text-foreground">
                        {pill.label === "AVOID"
                          ? "\u201Cpeanut butter\u201D \u2192 Peanuts"
                          : pill.label === "CAUTION"
                            ? "Facility trace: tree nuts"
                            : "No other matches found"}
                      </span>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${pill.classes}`}
                      >
                        <PillIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        {pill.label}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        </section>

        {/* How it works */}
        <section className="border-y border-border bg-card">
          <div className="mx-auto w-full max-w-6xl px-6 py-16">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="font-heading text-3xl font-bold tracking-tight text-foreground">
                How it works
              </h2>
              <p className="mt-3 text-muted-foreground">
                Three steps between the shelf and your plate.
              </p>
            </div>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {HOW_IT_WORKS.map((step) => {
                const StepIcon = step.icon;
                return (
                  <Card key={step.step} size="sm">
                    <CardContent className="gap-4 py-6">
                      <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <StepIcon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-primary">
                          Step {step.step}
                        </p>
                        <h3 className="mt-1 font-heading text-lg font-semibold text-foreground">
                          {step.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                          {step.body}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto w-full max-w-6xl px-6 py-16">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-heading text-3xl font-bold tracking-tight text-foreground">
              Built for allergy safety
            </h2>
            <p className="mt-3 text-muted-foreground">
              Every layer of SafePlate is designed so a dangerous product can
              never look safe.
            </p>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {FEATURES.map((feature) => {
              const FeatureIcon = feature.icon;
              return (
                <Card key={feature.title}>
                  <CardContent className="gap-4 py-6">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <FeatureIcon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-heading text-lg font-semibold text-foreground">
                        {feature.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {feature.body}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto w-full max-w-6xl px-6 pb-16">
          <div className="rounded-2xl border border-primary/30 bg-primary/5 px-6 py-12 text-center sm:px-12">
            <h2 className="font-heading text-3xl font-bold tracking-tight text-foreground">
              Food confidence starts here.
            </h2>
            <p className="mx-auto mt-3 max-w-md text-muted-foreground">
              Create your private profile and start scanning labels against
              your allergies.
            </p>
            <Link
              href="/signup"
              className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-lg bg-primary px-6 text-base font-semibold text-primary-foreground shadow-sm hover:bg-primary/80"
            >
              Create your profile
            </Link>
            <p className="mt-4 text-xs text-muted-foreground">
              Guidance only — always check the package and consult your
              clinician.
            </p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-6 px-6 py-10 sm:flex-row sm:justify-between">
          <BrandMark />
          <nav
            className="flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground"
            aria-label="Footer"
          >
            <Link href="/login" className="hover:text-foreground">
              Sign in
            </Link>
            <Link href="/signup" className="hover:text-foreground">
              Create account
            </Link>
            <Link href="/profile" className="hover:text-foreground">
              Allergy profile
            </Link>
          </nav>
          <p className="text-sm text-muted-foreground">
            Guidance only — always check the package.
          </p>
        </div>
      </footer>
    </div>
  );
}
