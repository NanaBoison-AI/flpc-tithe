import Image from "next/image";

/** Shared frame for the signed-out screens (sign in, forgot password): church logo on a frosted-glass card. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <main className="auth-scene">
      <div className="auth-blobs" aria-hidden="true"><span className="auth-blob a" /><span className="auth-blob b" /><span className="auth-blob c" /><span className="auth-blob d" /><span className="auth-blob e" /></div>
      <div className="auth-card">
        <Image src="/flpc-logo.png" alt="First Love Church logo" width={508} height={281} priority className="auth-logo" />
        <h1 className="auth-title">{title}</h1>
        {subtitle && <p className="auth-sub">{subtitle}</p>}
        {children}
        <p className="auth-foot">Staff access only</p>
      </div>
    </main>
  );
}
