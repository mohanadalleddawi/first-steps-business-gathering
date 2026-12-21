import { useEffect, useRef } from "react";
import DOMPurify from "dompurify";
import { Bold, Heading2, Italic, List, ListOrdered, RemoveFormatting } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ALLOWED = { ALLOWED_TAGS: ["b", "strong", "i", "em", "u", "h2", "h3", "p", "div", "br", "ul", "ol", "li"], ALLOWED_ATTR: [] as string[] };

/** Stored text may be plain (line breaks) or formatted HTML; both become safe HTML for the editor. */
export function toHtml(content: string) {
  const looksHtml = /<(p|div|br|b|i|h2|h3|ul|ol|li|strong|em)\b/i.test(content);
  const html = looksHtml ? content : content.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");
  return DOMPurify.sanitize(html, ALLOWED);
}

export function toPlainText(content: string) {
  const el = document.createElement("div");
  el.innerHTML = toHtml(content).replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|h2|h3|li)>/gi, "\n");
  return (el.textContent ?? "").replace(/\n{3,}/g, "\n\n").trim();
}

export function RichEditor({ docKey, value, onChange, readOnly = false, mono = false, placeholder }: {
  /** Changing this key loads a different document into the editor. */
  docKey: string;
  value: string;
  onChange: (html: string) => void;
  readOnly?: boolean;
  mono?: boolean;
  placeholder?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.innerHTML = toHtml(value);
    // Load content only when the document changes, never while typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docKey]);

  const run = (command: string, arg?: string) => {
    ref.current?.focus();
    document.execCommand(command, false, arg);
    if (ref.current) onChange(DOMPurify.sanitize(ref.current.innerHTML, ALLOWED));
  };

  const tools = [
    { icon: Bold, label: "Bold", fn: () => run("bold") },
    { icon: Italic, label: "Italic", fn: () => run("italic") },
    { icon: Heading2, label: "Heading", fn: () => run("formatBlock", "h2") },
    { icon: List, label: "Bullet list", fn: () => run("insertUnorderedList") },
    { icon: ListOrdered, label: "Numbered list", fn: () => run("insertOrderedList") },
    { icon: RemoveFormatting, label: "Clear formatting", fn: () => { run("removeFormat"); run("formatBlock", "div"); } },
  ];

  return (
    <div className="overflow-hidden rounded-lg border bg-background">
      {!readOnly ? (
        <div className="flex flex-wrap gap-0.5 border-b bg-card px-2 py-1.5" role="toolbar" aria-label="Formatting">
          {tools.map((t) => (
            <Button key={t.label} type="button" variant="ghost" size="icon-sm" aria-label={t.label} title={t.label} onMouseDown={(e) => e.preventDefault()} onClick={t.fn}>
              <t.icon />
            </Button>
          ))}
        </div>
      ) : null}
      <div
        ref={ref}
        role="textbox"
        aria-multiline="true"
        aria-label="Document text"
        aria-readonly={readOnly}
        contentEditable={!readOnly}
        suppressContentEditableWarning
        data-placeholder={placeholder ?? "Start writing…"}
        onInput={(e) => onChange(DOMPurify.sanitize(e.currentTarget.innerHTML, ALLOWED))}
        className={cn(
          "min-h-[420px] px-6 py-5 text-[15px] leading-7 text-foreground outline-hidden empty:before:text-muted-foreground empty:before:content-[attr(data-placeholder)]",
          "[&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_ol]:list-decimal [&_ol]:ps-6 [&_ul]:list-disc [&_ul]:ps-6",
          mono && "font-mono text-sm leading-6",
        )}
      />
    </div>
  );
}
