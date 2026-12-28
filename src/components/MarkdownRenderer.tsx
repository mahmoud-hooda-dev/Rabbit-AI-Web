import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
  animateReveal?: boolean;
  isStreaming?: boolean;
}

/**
 * Splits plain text into word & whitespace tokens while keeping every word intact
 * so Arabic ligatures/RTL shaping never breaks, and wraps each word in a subtle
 * fade-in span only while actively streaming.
 */
function renderStreamingWords(text: string, keyPrefix: string): React.ReactNode {
  const parts = text.match(/\S+|\s+/g);
  if (!parts) return text;
  return parts.map((part, idx) => {
    if (/^\s+$/.test(part)) {
      return part;
    }
    return (
      <span key={`${keyPrefix}-${idx}`} className="ai-type-word">
        {part}
      </span>
    );
  });
}

function enhanceChildrenForStreaming(
  children: React.ReactNode,
  isStreaming: boolean,
  keyPrefix = 's'
): React.ReactNode {
  if (!isStreaming) return children;
  return React.Children.map(children, (child, idx) => {
    if (typeof child === 'string') {
      return renderStreamingWords(child, `${keyPrefix}-${idx}`);
    }
    if (React.isValidElement(child)) {
      const childProps = child.props as { children?: React.ReactNode; className?: string };
      // Skip code blocks / inline code so monospace formatting stays untouched
      if (child.type === 'code' || child.type === 'pre') {
        return child;
      }
      if (childProps?.children !== undefined) {
        return React.cloneElement(
          child,
          undefined,
          enhanceChildrenForStreaming(childProps.children, true, `${keyPrefix}-${idx}`)
        );
      }
    }
    return child;
  });
}

/**
 * Drives a fast, silky-smooth adaptive reveal buffer during AI streaming so
 * incoming chunks glide onto screen smoothly word-by-word instead of popping in.
 */
function useSmoothStreamText(content: string, isStreaming: boolean): string {
  const [displayedLen, setDisplayedLen] = useState(() =>
    isStreaming ? Math.min(content.length, 6) : content.length
  );
  const targetRef = useRef(content);
  const displayedRef = useRef(isStreaming ? Math.min(content.length, 6) : content.length);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number>(0);

  targetRef.current = content;

  useEffect(() => {
    if (!isStreaming) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      displayedRef.current = content.length;
      setDisplayedLen(content.length);
      return;
    }

    // If a new shorter message replaced the previous one, reset cursor cleanly
    if (content.length < displayedRef.current) {
      displayedRef.current = content.length;
      setDisplayedLen(content.length);
    }

    // Respect prefers-reduced-motion: show incoming chunks immediately
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      displayedRef.current = content.length;
      setDisplayedLen(content.length);
      return;
    }

    const tick = (ts: number) => {
      if (!lastTsRef.current) lastTsRef.current = ts;
      const dt = Math.min(0.05, Math.max(0.008, (ts - lastTsRef.current) / 1000));
      lastTsRef.current = ts;

      const target = targetRef.current;
      const current = displayedRef.current;
      if (current < target.length) {
        const backlog = target.length - current;
        // Fast baseline (~240 chars/s) with adaptive catch-up so long replies never lag
        const speed = 240 + backlog * 9.5;
        let next = Math.min(target.length, current + Math.max(2, Math.ceil(speed * dt)));

        // Advance to end of the current word boundary when close so words materialize cleanly
        if (next < target.length) {
          const nextSpace = target.indexOf(' ', next);
          const nextNewline = target.indexOf('\n', next);
          const boundary =
            nextSpace !== -1 && nextNewline !== -1
              ? Math.min(nextSpace, nextNewline)
              : nextSpace !== -1
                ? nextSpace
                : nextNewline;
          if (boundary !== -1 && boundary - next <= 10) {
            next = boundary;
          }
        }

        if (next > current) {
          displayedRef.current = next;
          setDisplayedLen(next);
        }
      }

      if (displayedRef.current < targetRef.current.length || isStreaming) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    if (rafRef.current === null) {
      lastTsRef.current = 0;
      rafRef.current = requestAnimationFrame(tick);
    }

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [content, isStreaming]);

  return isStreaming ? content.slice(0, displayedLen) : content;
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
    <div dir="ltr" className="my-2.5 rounded-xl overflow-hidden bg-neutral-200/75 dark:bg-[#131314] ai-stream-block">
      <div className="flex items-center justify-between px-3 py-1.5 text-[11px] text-neutral-600 dark:text-neutral-400 bg-neutral-300/45 dark:bg-white/[0.03]">
        <span className="font-mono-code lowercase">{match ? match[1] : 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="spring-tap flex items-center gap-1 px-2 py-0.5 rounded-md hover:bg-black/5 dark:hover:bg-white/10 text-neutral-700 dark:text-neutral-300"
        >
          {copied ? (
            <Check className="w-3 h-3 action-pop text-teal-500" />
          ) : (
            <Copy className="w-3 h-3" />
          )}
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
  isStreaming = false,
}) => {
  const renderedContent = useSmoothStreamText(content, isStreaming);
  const blockAnim = isStreaming ? 'ai-stream-block' : '';

  return (
    <div
      className={`prose-rabbit text-[13.5px] sm:text-[14.5px] leading-relaxed text-neutral-900 dark:text-neutral-100 break-words ${
        animateReveal && !isStreaming ? 'glass-text-reveal' : ''
      } ${isStreaming ? 'prose-streaming' : ''}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className={`font-display text-lg sm:text-xl font-semibold mt-3 mb-1.5 text-neutral-950 dark:text-white ${blockAnim}`}>
              {enhanceChildrenForStreaming(children, isStreaming, 'h1')}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className={`font-display text-base sm:text-lg font-semibold mt-3 mb-1.5 text-neutral-950 dark:text-white ${blockAnim}`}>
              {enhanceChildrenForStreaming(children, isStreaming, 'h2')}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className={`font-display text-sm sm:text-base font-semibold mt-2.5 mb-1 text-neutral-900 dark:text-neutral-100 ${blockAnim}`}>
              {enhanceChildrenForStreaming(children, isStreaming, 'h3')}
            </h3>
          ),
          p: ({ children }) => (
            <p className={`mb-2.5 last:mb-0 ${blockAnim}`}>
              {enhanceChildrenForStreaming(children, isStreaming, 'p')}
            </p>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-4 mb-2.5 space-y-1">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-4 mb-2.5 space-y-1">{children}</ol>
          ),
          li: ({ children }) => (
            <li className={`leading-relaxed ${blockAnim}`}>
              {enhanceChildrenForStreaming(children, isStreaming, 'li')}
            </li>
          ),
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
            <blockquote className={`my-2.5 pl-3 py-1 text-neutral-600 dark:text-neutral-300 bg-neutral-200/50 dark:bg-white/[0.04] rounded-xl pr-2.5 ${blockAnim}`}>
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className={`my-2.5 overflow-x-auto rounded-xl bg-neutral-200/60 dark:bg-[#131314] ${blockAnim}`}>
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
        {renderedContent}
      </ReactMarkdown>
    </div>
  );
};
