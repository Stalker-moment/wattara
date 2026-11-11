"use client";
import { useMemo, useState } from "react";
import { Braces, ChevronLeft, ChevronRight, WrapText } from "lucide-react";
import { tokenizeJsonLine } from "@/lib/jsonSyntax";
export default function JsonCodeViewer({ json }: { json: string }) {
  const [page, setPage] = useState(0),
    [wrap, setWrap] = useState(false);
  const lines = useMemo(() => json.split("\n"), [json]);
  const pageSize = 160;
  const pages = Math.max(1, Math.ceil(lines.length / pageSize));
  const current = Math.min(page, pages - 1);
  const visible = useMemo(
    () =>
      lines
        .slice(current * pageSize, (current + 1) * pageSize)
        .map(tokenizeJsonLine),
    [lines, current],
  );
  return (
    <section className="json-editor" aria-label="JSON berwarna">
      <div className="json-editor-header">
        <div>
          <span className="editor-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <Braces size={14} />
          <span>sensor-kos.json</span>
          <small>JSON</small>
        </div>
        <button aria-pressed={wrap} onClick={() => setWrap((v) => !v)}>
          <WrapText size={14} />
          Bungkus baris
        </button>
      </div>
      <pre
        className={`raw-json ${wrap ? "wrap-lines" : ""}`}
        tabIndex={0}
        aria-label="Kode JSON"
      >
        <code>
          {visible.map((tokens, index) => (
            <span
              className="json-line"
              data-line={current * pageSize + index + 1}
              key={current * pageSize + index}
            >
              {tokens.map((token, k) => (
                <span key={k} className={`json-token json-${token.kind}`}>
                  {token.text}
                </span>
              ))}
              {index < visible.length - 1 ? "\n" : ""}
            </span>
          ))}
        </code>
      </pre>
      <div className="json-editor-footer">
        <div className="json-token-legend">
          {[
            ["key", "Kunci"],
            ["string", "Teks"],
            ["number", "Angka"],
            ["boolean", "Boolean"],
            ["null", "Null"],
          ].map(([kind, label]) => (
            <span className={`json-${kind}`} key={kind}>
              <i />
              {label}
            </span>
          ))}
        </div>
        <div className="json-pages">
          <span>
            Baris {current * pageSize + 1}–
            {Math.min((current + 1) * pageSize, lines.length)} / {lines.length}
          </span>
          <button
            aria-label="Halaman JSON sebelumnya"
            disabled={current === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          >
            <ChevronLeft size={15} />
          </button>
          <button
            aria-label="Halaman JSON berikutnya"
            disabled={current + 1 >= pages}
            onClick={() => setPage((p) => p + 1)}
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
      {pages > 1 && (
        <p className="json-pagination-note">
          Warna ditampilkan per 160 baris agar ringan. Salin JSON dan Unduh
          tetap menyertakan seluruh data.
        </p>
      )}
    </section>
  );
}
