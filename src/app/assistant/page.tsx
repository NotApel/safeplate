import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import {
  AssistantChat,
  type ChatMessage,
} from "@/components/assistant/assistant-chat";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function AssistantPage({
  searchParams,
}: {
  searchParams: Promise<{ scanId?: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <AssistantContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AssistantContent({
  searchParams,
}: {
  searchParams: Promise<{ scanId?: string }>;
}) {
  await connection();
  const { scanId } = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // When opened from a scan, load its authoritative context server-side
  let scanBanner: {
    productName: string;
    verdict: string;
    scanId: string;
  } | null = null;

  if (scanId && UUID_PATTERN.test(scanId)) {
    const { data: scan } = await supabase
      .from("scans")
      .select("id, user_id, product_name, verdict")
      .eq("id", scanId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (scan) {
      scanBanner = {
        productName: scan.product_name ?? "",
        verdict: scan.verdict,
        scanId: scan.id,
      };
    }
  }

  // Load recent general chat history (last 30 messages)
  const { data: history } = await supabase
    .from("chat_messages")
    .select("role, content, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(30);

  const messages = ((history ?? []) as ChatMessage[]).slice().reverse();

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Assistant</h1>
          <p className="text-sm text-muted-foreground">
            Ask about ingredients, allergen matches, or why a scan received its
            verdict.
          </p>
        </div>

        <AssistantChat initialMessages={messages} scanBanner={scanBanner} />
      </div>
    </AppShell>
  );
}
