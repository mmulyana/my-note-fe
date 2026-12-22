import { format, isValid, parseISO } from "date-fns";

const PRIORITY_LABELS: Record<string, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

const PRIORITY_BARS: Record<string, number> = { high: 3, medium: 2, low: 1 };

const SVG_NS = "http://www.w3.org/2000/svg";

function priorityBars(priority: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 11 11");
  svg.setAttribute("aria-hidden", "true");
  const active = PRIORITY_BARS[priority] ?? 1;
  [
    [0, 5, 6],
    [4, 2.5, 8.5],
    [8, 0, 11],
  ].forEach(([x, y, h], i) => {
    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("x", String(x));
    rect.setAttribute("y", String(y));
    rect.setAttribute("width", "3");
    rect.setAttribute("height", String(h));
    rect.setAttribute("rx", "1.5");
    if (i >= active) rect.setAttribute("class", "off");
    svg.appendChild(rect);
  });
  return svg;
}

function calendarIcon(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "stroke");
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute(
    "d",
    "M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM16 3v4M8 3v4M4 11h16",
  );
  svg.appendChild(path);
  return svg;
}

function badge(kind: string, value: string, text: string, icon?: Element): HTMLElement {
  const el = document.createElement("span");
  el.className = "task-badge";
  el.dataset.kind = kind;
  el.dataset.value = value;
  if (icon) el.appendChild(icon);
  if (text) el.appendChild(document.createTextNode(text));
  else el.setAttribute("aria-label", `${value} priority`);
  return el;
}

export function renderBadges(
  priority: string,
  deadline: string | null,
  checked: boolean,
  compact = false,
  tags: string[] = [],
): HTMLElement {
  const wrap = document.createElement("span");
  wrap.className = "task-badges";
  if (checked) wrap.dataset.checked = "true";
  if (compact) wrap.dataset.compact = "true";
  wrap.contentEditable = "false";
  if (priority && PRIORITY_LABELS[priority]) {
    wrap.appendChild(
      badge(
        "priority",
        priority,
        compact ? "" : PRIORITY_LABELS[priority],
        priorityBars(priority),
      ),
    );
  }
  if (deadline) {
    const parsed = parseISO(deadline);
    const valid = isValid(parsed);
    wrap.appendChild(
      compact
        ? badge("deadline", deadline, valid ? format(parsed, "dd/MM/yy") : deadline)
        : badge("deadline", deadline, valid ? format(parsed, "d MMM yyyy") : deadline, calendarIcon()),
    );
  }
  tags.forEach((tag) => wrap.appendChild(badge("tag", tag, `#${tag}`)));
  return wrap;
}

export function bellIcon(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "rich-reminder-icon stroke");
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute(
    "d",
    "M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6M9 17v1a3 3 0 0 0 6 0v-1M21 6.727a11.05 11.05 0 0 0 -2.794 -3.727M3 6.727a11.05 11.05 0 0 1 2.792 -3.727",
  );
  svg.appendChild(path);
  return svg;
}
