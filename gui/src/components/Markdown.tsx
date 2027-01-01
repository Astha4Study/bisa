import type { ReactNode } from 'react';

type Align = 'left' | 'center' | 'right';

function safeHref(raw: string): string | null {
  try {
    const url = new URL(raw, 'https://bisa.invalid');
    if (
      url.protocol === 'http:' ||
      url.protocol === 'https:' ||
      url.protocol === 'mailto:'
    ) {
      return raw;
    }
  } catch {
    // URL tidak valid
  }
  return null;
}

/** Renderer markdown ringan & aman (tanpa dangerouslySetInnerHTML). */
function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern =
    /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|~~[^~]+~~|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const token = match[0];
    if (token.startsWith('***')) {
      nodes.push(
        <strong key={key++}>
          <em>{token.slice(3, -3)}</em>
        </strong>,
      );
    } else if (token.startsWith('**')) {
      nodes.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('~~')) {
      nodes.push(<del key={key++}>{token.slice(2, -2)}</del>);
    } else if (token.startsWith('`')) {
      nodes.push(
        <code
          className="rounded bg-muted px-1 py-0.5 font-mono text-[13px]"
          key={key++}
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('[')) {
      const m = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      const href = m ? safeHref(m[2].trim()) : null;
      if (m && href) {
        nodes.push(
          <a
            className="text-blue-600 underline dark:text-blue-400"
            href={href}
            key={key++}
            rel="noreferrer"
            target="_blank"
          >
            {m[1]}
          </a>,
        );
      } else {
        nodes.push(m ? m[1] : token);
      }
    } else {
      nodes.push(<em key={key++}>{token.slice(1, -1)}</em>);
    }
    last = match.index + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function splitTableRow(line: string): string[] {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  const cells: string[] = [];
  let cur = '';
  let inCode = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '\\' && s[i + 1] === '|') {
      cur += '|';
      i++;
      continue;
    }
    if (ch === '`') {
      inCode = !inCode;
      cur += ch;
      continue;
    }
    if (ch === '|' && !inCode) {
      cells.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

function isSeparatorRow(line: string): boolean {
  if (!line.includes('-')) return false;
  const cells = splitTableRow(line);
  return (
    cells.length > 0 &&
    cells.every((cell) => /^:?-{3,}:?$/.test(cell.replace(/\s+/g, '')))
  );
}

function isTableStart(lines: string[], i: number): boolean {
  return (
    lines[i]?.includes('|') === true &&
    i + 1 < lines.length &&
    isSeparatorRow(lines[i + 1])
  );
}

function rowAlign(cell: string): Align {
  const left = cell.startsWith(':');
  const right = cell.endsWith(':');
  if (left && right) return 'center';
  if (right) return 'right';
  return 'left';
}

function alignClass(align: Align): string {
  if (align === 'center') return 'text-center';
  if (align === 'right') return 'text-right';
  return 'text-left';
}

const HR_PATTERN = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/;

function isBlockStart(lines: string[], i: number): boolean {
  const line = lines[i];
  return (
    line.trim().startsWith('```') ||
    /^#{1,6}\s+/.test(line) ||
    HR_PATTERN.test(line) ||
    /^\s*>\s?/.test(line) ||
    /^\s*[-*]\s+/.test(line) ||
    /^\s*\d+\.\s+/.test(line) ||
    isTableStart(lines, i)
  );
}

export function Markdown({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  const lines = text.split('\n');
  let i = 0;
  let key = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim().startsWith('```')) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        code.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(
        <pre
          className="overflow-x-auto rounded-md border bg-muted/50 p-3 font-mono text-xs"
          key={key++}
        >
          <code>{code.join('\n')}</code>
        </pre>,
      );
      continue;
    }
    if (isTableStart(lines, i)) {
      const headers = splitTableRow(lines[i]);
      const aligns = splitTableRow(lines[i + 1]).map(rowAlign);
      i += 2;
      const rows: string[][] = [];
      while (
        i < lines.length &&
        lines[i].trim() !== '' &&
        lines[i].includes('|')
      ) {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      blocks.push(
        <div
          className="overflow-x-auto rounded-md border border-border"
          key={key++}
        >
          <table className="w-full border-collapse text-sm">
            <thead className="bg-muted/40">
              <tr>
                {headers.map((cell, ci) => (
                  <th
                    className={`border-b border-border px-3 py-2 font-label text-xs font-medium text-muted-foreground ${alignClass(aligns[ci] ?? 'left')}`}
                    key={ci}
                    scope="col"
                  >
                    {renderInline(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((cells, ri) => (
                <tr key={ri}>
                  {headers.map((_, ci) => (
                    <td
                      className={`px-3 py-2 align-top font-sans text-[13px] leading-5 ${alignClass(aligns[ci] ?? 'left')}`}
                      key={ci}
                    >
                      {renderInline(cells[ci] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }
    if (HR_PATTERN.test(line)) {
      blocks.push(<hr className="border-border" key={key++} />);
      i++;
      continue;
    }
    if (/^\s*>\s?/.test(line)) {
      const quoted: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quoted.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      blocks.push(
        <blockquote
          className="whitespace-pre-wrap border-l-2 border-border pl-3 text-muted-foreground"
          key={key++}
        >
          {renderInline(quoted.join('\n'))}
        </blockquote>,
      );
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const cls =
        level === 1
          ? 'text-lg font-semibold'
          : level === 2
            ? 'text-base font-semibold'
            : 'text-sm font-semibold';
      blocks.push(
        <p className={cls} key={key++}>
          {renderInline(heading[2])}
        </p>,
      );
      i++;
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul className="list-disc space-y-1 pl-5" key={key++}>
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it)}</li>
          ))}
        </ul>,
      );
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol className="list-decimal space-y-1 pl-5" key={key++}>
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it)}</li>
          ))}
        </ol>,
      );
      continue;
    }
    if (line.trim() === '') {
      i++;
      continue;
    }
    const para: string[] = [line];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !isBlockStart(lines, i)
    ) {
      para.push(lines[i]);
      i++;
    }
    blocks.push(
      <p className="whitespace-pre-wrap" key={key++}>
        {renderInline(para.join('\n'))}
      </p>,
    );
  }
  return <div className="flex flex-col gap-2">{blocks}</div>;
}
