import { Node } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { ReminderView } from "@/components/editor/reminder-view";

export const REMINDER_NAME = "reminder";

export interface ReminderAttrs {
  title: string;
  // note: yyyy-MM-dd, kosong selama belum dipilih
  date: string;
  // note: HH:mm, kosong berarti reminder per hari saja
  time: string;
}

const dataAttr = (name: keyof ReminderAttrs) => {
  const key = `data-${name}`;
  return {
    default: "",
    parseHTML: (el: HTMLElement) => el.getAttribute(key) ?? "",
    renderHTML: (attrs: Record<string, unknown>) => {
      const value = attrs[name];
      return typeof value === "string" && value ? { [key]: value } : {};
    },
  };
};

export const Reminder = Node.create({
  name: REMINDER_NAME,
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      title: dataAttr("title"),
      date: dataAttr("date"),
      time: dataAttr("time"),
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="reminder"]' }];
  },

  // note: sisa waktu tidak ditulis ke HTML karena basi begitu disimpan; preview menghitungnya saat render
  renderHTML({ node }) {
    const { title, date, time } = node.attrs as ReminderAttrs;
    return [
      "div",
      {
        class: "rich-reminder",
        "data-type": "reminder",
        ...(title ? { "data-title": title } : {}),
        ...(date ? { "data-date": date } : {}),
        ...(time ? { "data-time": time } : {}),
      },
      title || "Reminder",
      date ? ` · ${date}${time ? ` ${time}` : ""}` : "",
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ReminderView);
  },
});
