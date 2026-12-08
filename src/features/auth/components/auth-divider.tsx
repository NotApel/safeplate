export function AuthDivider() {
  return (
    <div className="flex items-center gap-3 text-xs text-muted-foreground">
      <span className="h-px flex-1 bg-border" aria-hidden="true" />
      <span>or continue with email</span>
      <span className="h-px flex-1 bg-border" aria-hidden="true" />
    </div>
  );
}
