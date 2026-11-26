import React from "react";
import { ExternalLink } from "lucide-react";
import { GroundingSource } from "../types";

interface MarkdownMessageProps {
  text: string;
  sources?: GroundingSource[];
  isUser?: boolean;
}

function renderInlineFormatting(line: string, keyPrefix: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold">
          {token.slice(2, -2)}
        </strong>
      );
    } else {
      const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
      if (linkMatch) {
        parts.push(
          <a
            key={`${keyPrefix}-a-${idx}`}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-current/50 hover:decoration-current font-medium"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        parts.push(token);
      }
    }

    lastIndex = match.index + token.length;
    idx += 1;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }

  return parts;
}

export const MarkdownMessage: React.FC<MarkdownMessageProps> = ({
  text,
  sources,
  isUser = false,
}) => {
  const lines = text.split("\n");

  return (
    <div className="space-y-2 text-[15px] leading-relaxed">
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={`sp-${index}`} className="h-1" />;
        }

        if (line.startsWith("### ") || line.startsWith("## ")) {
          const content = line.replace(/^#{2,3}\s+/, "");
          return (
            <p key={`h-${index}`} className="font-bold text-base pt-1">
              {renderInlineFormatting(content, `h-${index}`)}
            </p>
          );
        }

        const numberedMatch = line.match(/^(\d+)\.\s+(.*)$/);
        if (numberedMatch) {
          return (
            <div key={`ol-${index}`} className="flex items-start gap-2.5 pl-0.5">
              <span
                className={`tabular-nums font-bold shrink-0 mt-0.5 text-xs w-5 h-5 rounded-full flex items-center justify-center ${
                  isUser
                    ? "bg-white/20 text-white"
                    : "bg-stone-200/80 text-stone-800"
                }`}
              >
                {numberedMatch[1]}
              </span>
              <span className="flex-1">
                {renderInlineFormatting(numberedMatch[2], `ol-${index}`)}
              </span>
            </div>
          );
        }

        if (line.startsWith("- ") || line.startsWith("* ")) {
          const content = line.slice(2);
          return (
            <div key={`ul-${index}`} className="flex items-start gap-2.5 pl-1">
              <span
                aria-hidden="true"
                className={`mt-2 w-1.5 h-1.5 rounded-full shrink-0 ${
                  isUser ? "bg-white/80" : "bg-[#9A7148]"
                }`}
              />
              <span className="flex-1">
                {renderInlineFormatting(content, `ul-${index}`)}
              </span>
            </div>
          );
        }

        return (
          <p key={`p-${index}`}>
            {renderInlineFormatting(line, `p-${index}`)}
          </p>
        );
      })}

      {sources && sources.length > 0 && (
        <div className="pt-2.5 mt-2.5 border-t border-stone-200/80">
          <p className="text-xs font-semibold text-stone-500 mb-1.5">
            Fuentes consultadas en línea:
          </p>
          <ul className="space-y-1">
            {sources.map((src, i) => (
              <li key={`${src.url}-${i}`}>
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-[#226628] hover:text-[#184D1D] underline decoration-[#226628]/40 break-all"
                >
                  <ExternalLink className="w-3 h-3 shrink-0" />
                  <span>{src.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
