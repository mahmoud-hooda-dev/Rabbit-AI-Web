import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
  animateReveal?: boolean;
}

const CodeBlock: React.FC<{
  inline?: boolean;
  className?: string;
  children?: React.ReactNode;
}> = ({ inline, className, children, ...props }) => {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || '');
  const codeText = String(children ?? '').replace(/\n$/, '');

  if (inline || (!match && !codeText.includes('\n'))) {
    return (
      <code
        className="font-mono-code text-[0.86em] px-1.5 py-0.5 rounded-md bg-neutral-200/80 dark:bg-neutral-800/90 text-neutral-900 dark:text-neutral-100"
        {...props}
      >
        {children}
      </code>
    );
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div dir="ltr" className="my-2.5 rounded-xl overflow-hidden bg-neutral-200/75 dark:bg-[#131314]">
      <div className="flex items-center justify-between px-3 py-1.5 text-[11px] text-neutral-600 dark:text-neutral-400 bg-neutral-300/45 dark:bg-white/[0.03]">
        <span className="font-mono-code lowercase">{match ? match[1] : 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md hover:bg-black/5 dark:hover:bg-white/10 transition-colors text-neutral-700 dark:text-neutral-300"
        >
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-xs leading-relaxed font-mono-code text-neutral-900 dark:text-neutral-100">
        <code className={className} {...props}>
          {codeText}
        </code>
      </pre>
    </div>
  );
};

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  animateReveal = false,
}) => {
  return (
    <div
      className={`prose-rabbit text-[13.5px] sm:text-[14.5px] leading-relaxed text-neutral-900 dark:text-neutral-100 break-words ${
        animateReveal ? 'glass-text-reveal' : ''
      }`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="font-display text-lg sm:text-xl font-semibold mt-3 mb-1.5 text-neutral-950 dark:text-white">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="font-display text-base sm:text-lg font-semibold mt-3 mb-1.5 text-neutral-950 dark:text-white">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="font-display text-sm sm:text-base font-semibold mt-2.5 mb-1 text-neutral-900 dark:text-neutral-100">
              {children}
            </h3>
          ),
          p: ({ children }) => <p className="mb-2.5 last:mb-0">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc pl-4 mb-2.5 space-y-1">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-4 mb-2.5 space-y-1">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-neutral-400 dark:decoration-neutral-500 underline-offset-4 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors"
            >
              {children}
            </a>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-2.5 pl-3 py-1 text-neutral-600 dark:text-neutral-300 bg-neutral-200/50 dark:bg-white/[0.04] rounded-xl pr-2.5">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="my-2.5 overflow-x-auto rounded-xl bg-neutral-200/60 dark:bg-[#131314]">
              <table className="w-full text-left text-xs border-collapse">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="px-2.5 py-1.5 font-semibold text-neutral-800 dark:text-neutral-200 bg-neutral-300/40 dark:bg-white/[0.04]">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-2.5 py-1.5 border-t border-neutral-300/40 dark:border-white/[0.06] font-mono-code text-xs">
              {children}
            </td>
          ),
          code: CodeBlock as React.ComponentType<React.HTMLAttributes<HTMLElement>>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};
