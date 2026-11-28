"use client";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
const Owner = createContext<string | undefined>(undefined);
interface PanelProps {
  id: string;
  parent?: string;
  open: boolean;
  panel: RefObject<HTMLDivElement | null>;
  position: {
    left: number;
    top?: number;
    bottom?: number;
    width: number;
    maxHeight: number;
  };
}
export function FloatingPanel({
  children,
  className = "",
  label,
  role = "dialog",
  noTranslate = false,
  id,
  parent,
  open,
  panel,
  position,
}: PanelProps & {
  children: ReactNode;
  className?: string;
  label: string;
  role?: "dialog" | "listbox";
  noTranslate?: boolean;
}) {
  return open
    ? createPortal(
        <Owner.Provider value={id}>
          <div
            ref={panel}
            id={id}
            role={role}
            aria-label={label}
            data-ui-popover
            data-popover-owner={parent}
            data-no-translate={noTranslate ? "true" : undefined}
            className={`floating-panel ${className}`}
            style={{ position: "fixed", ...position }}
          >
            {children}
          </div>
        </Owner.Provider>,
        document.body,
      )
    : null;
}
export function useFloatingPanel(width?: number, preferredHeight = 300) {
  const id = useId().replace(/:/g, "");
  const parent = useContext(Owner);
  const anchor = useRef<HTMLButtonElement>(null),
    panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false),
    [position, setPosition] = useState<PanelProps["position"]>({
      left: 0,
      top: 0,
      width: 280,
      maxHeight: 320,
    });
  function measure() {
    const rect = anchor.current?.getBoundingClientRect();
    if (!rect) return;
    const w = Math.min(width ?? Math.max(rect.width, 200), innerWidth - 24);
    const below = innerHeight - rect.bottom - 16,
      above = rect.top - 16,
      down = below >= Math.min(preferredHeight, above);
    setPosition({
      left: Math.max(12, Math.min(rect.left, innerWidth - w - 12)),
      top: down ? rect.bottom + 7 : undefined,
      bottom: down ? undefined : innerHeight - rect.top + 7,
      width: w,
      maxHeight: Math.max(100, Math.min(380, down ? below : above)),
    });
  }
  function show() {
    measure();
    setOpen(true);
  }
  function close(returnFocus = false) {
    setOpen(false);
    if (returnFocus) anchor.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!open) return;
    function outside(e: PointerEvent) {
      const t = e.target as Element;
      if (
        anchor.current?.contains(t) ||
        panel.current?.contains(t) ||
        t.closest(`[data-popover-owner="${id}"]`)
      )
        return;
      setOpen(false);
    }
    function key(e: KeyboardEvent) {
      if (
        e.key === "Escape" &&
        !document.querySelector(`[data-popover-owner="${id}"]`)
      ) {
        e.preventDefault();
        setOpen(false);
        anchor.current?.focus({ preventScroll: true });
      }
    }
    const update = () => {
      const rect = anchor.current?.getBoundingClientRect();
      if (!rect) return;
      const w = Math.min(width ?? Math.max(rect.width, 200), innerWidth - 24),
        below = innerHeight - rect.bottom - 16,
        above = rect.top - 16,
        down = below >= Math.min(preferredHeight, above);
      setPosition({
        left: Math.max(12, Math.min(rect.left, innerWidth - w - 12)),
        top: down ? rect.bottom + 7 : undefined,
        bottom: down ? undefined : innerHeight - rect.top + 7,
        width: w,
        maxHeight: Math.max(100, Math.min(380, down ? below : above)),
      });
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    window.visualViewport?.addEventListener("resize", update);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      window.visualViewport?.removeEventListener("resize", update);
    };
  }, [open, id, width, preferredHeight]);
  return {
    id,
    anchor,
    panel,
    open,
    show,
    close,
    panelProps: { id, parent, open, panel, position },
  };
}
