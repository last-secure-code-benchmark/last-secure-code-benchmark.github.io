import CopyButton from "@/components/CopyButton";

/** A block of code or a command with a copy button. `copyText` overrides what is copied. */
export default function CodeBlock({ children, copyText, className = "" }: { children: string; copyText?: string; className?: string }) {
  return (
    <div className={`code ${className}`}>
      <pre>
        <code>{children}</code>
      </pre>
      <CopyButton text={copyText ?? children} />
    </div>
  );
}
