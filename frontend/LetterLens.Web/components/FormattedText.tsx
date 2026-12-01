import type { ReactNode } from "react";

/** Renders untrusted AI text as React nodes (no HTML parsing). Supports paragraphs, simple lists, headings and **bold**. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
      <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>
    ) : (
      part
    ),
  );
}

const BULLET = /^\s*(?:[-*•])\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;
const HEADING = /^\s*#{1,4}\s+(.*)$/;

export function FormattedText({ text }: { text: string }) {
  const blocks = text.replace(/\r\n/g, "\n").split(/\n{2,}/);
  return (
    <div className="space-y-4 text-[15px] leading-7 text-slate-800">
      {blocks.map((block, bi) => {
        const lines = block.split("\n").filter((l) => l.trim() !== "");
        if (lines.length === 0) return null;

        const first = HEADING.exec(lines[0]);
        const head = first ? (
          <h3 key={`h${bi}`} className="text-base font-semibold text-foreground">{inline(first[1])}</h3>
        ) : null;
        const rest = first ? lines.slice(1) : lines;

        let body: ReactNode = null;
        if (rest.length > 0 && rest.every((l) => BULLET.test(l))) {
          body = (
            <ul key={`u${bi}`} className="list-disc space-y-1.5 pl-5">
              {rest.map((l, i) => <li key={i}>{inline(BULLET.exec(l)![1])}</li>)}
            </ul>
          );
        } else if (rest.length > 0 && rest.every((l) => NUMBERED.test(l))) {
          body = (
            <ol key={`o${bi}`} className="list-decimal space-y-1.5 pl-5">
              {rest.map((l, i) => <li key={i}>{inline(NUMBERED.exec(l)![1])}</li>)}
            </ol>
          );
        } else if (rest.length > 0) {
          body = <p key={`p${bi}`} className="whitespace-pre-line">{inline(rest.join("\n"))}</p>;
        }

        return (
          <div key={bi} className="space-y-2">
            {head}
            {body}
          </div>
        );
      })}
    </div>
  );
}
