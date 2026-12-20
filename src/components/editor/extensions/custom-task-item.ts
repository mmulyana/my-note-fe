import { TaskItem } from "@tiptap/extension-list";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { Node as ProseNode } from "@tiptap/pm/model";
import { renderBadges } from "@/components/editor/task-badges-dom";
import { TaskItemView } from "@/components/editor/task-item-view";
import { newId } from "@/lib/utils";

// note: batas sengaja 2 level (todo + child), bukan karena schema
export const MAX_TODO_DEPTH = 2;
export const MAX_LIST_DEPTH = 5;

function deepestNested(node: ProseNode, typeName: string): number {
  let deepest = 0;
  node.forEach((child) => {
    const below = deepestNested(child, typeName);
    deepest = Math.max(deepest, child.type.name === typeName ? below + 1 : below);
  });
  return deepest;
}

export const CustomTaskItem = TaskItem.extend({
  addAttributes() {
    return {
      // keep the built-in attributes (checked, …)
      ...this.parent?.(),

      id: {
        default: null,
        parseHTML: (el) => el.getAttribute("data-id") || null,
        renderHTML: (attrs) => (attrs.id ? { "data-id": attrs.id } : {}),
      },

      deadline: {
        default: null,
        parseHTML: (el) => el.getAttribute("data-deadline") || null,
        renderHTML: (attrs) =>
          attrs.deadline ? { "data-deadline": attrs.deadline } : {},
      },

      today: {
        default: null,
        parseHTML: (el) => el.getAttribute("data-today") || null,
        renderHTML: (attrs) =>
          attrs.today ? { "data-today": attrs.today } : {},
      },

      tags: {
        default: [],
        parseHTML: (el) => {
          const raw = el.getAttribute("data-tags");
          return raw ? raw.split(",").filter(Boolean) : [];
        },
        renderHTML: (attrs) =>
          Array.isArray(attrs.tags) && attrs.tags.length > 0
            ? { "data-tags": attrs.tags.join(",") }
            : {},
      },

      priority: {
        default: "",
        parseHTML: (el) => el.getAttribute("data-priority") || "",
        renderHTML: (attrs) =>
          attrs.priority ? { "data-priority": attrs.priority } : {},
      },
    };
  },

  addKeyboardShortcuts() {
    return {
      ...this.parent?.(),
      Tab: ({ editor }) => {
        const { $from } = editor.state.selection;
        // note: item terdekat yang menentukan, jadi bullet di dalam todo mengikuti aturan list biasa
        let typeName: string | null = null;
        let current: ProseNode | null = null;
        let level = 0;
        for (let d = $from.depth; d > 0; d--) {
          const node = $from.node(d);
          const name = node.type.name;
          if (name !== this.name && name !== "listItem") continue;
          typeName ??= name;
          if (name !== typeName) continue;
          level++;
          current ??= node;
        }
        // note: di luar list Tab tetap ditelan seperti sebelumnya, biar fokus tidak lompat keluar editor
        if (!current || !typeName) return true;

        const max = typeName === this.name ? MAX_TODO_DEPTH : MAX_LIST_DEPTH;
        // note: item ikut membawa child-nya turun, jadi kedalaman terdalam di bawahnya juga dihitung
        if (level + deepestNested(current, typeName) >= max) return true;

        editor.commands.sinkListItem(typeName);
        return true;
      },
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(TaskItemView);
  },

  addProseMirrorPlugins() {
    const parentPlugins = this.parent?.() ?? [];
    const typeName = this.name;

    return [
      ...parentPlugins,
      new Plugin({
        key: new PluginKey("customTaskItemBadges"),
        props: {
          decorations: (state) => {
            const decorations: Decoration[] = [];
            state.doc.descendants((node, pos) => {
              if (node.type.name !== typeName) return;
              const priority: string = node.attrs.priority ?? "";
              const deadline: string | null = node.attrs.deadline ?? null;
              const tags: string[] = Array.isArray(node.attrs.tags) ? node.attrs.tags : [];
              const checked = Boolean(node.attrs.checked);
              if (!priority && !deadline && tags.length === 0) return;
              const first = node.firstChild;
              if (!first?.isTextblock) return;
              const end = pos + 1 + first.nodeSize - 1;
              decorations.push(
                Decoration.widget(end, () => renderBadges(priority, deadline, checked, false, tags), {
                  side: 1,
                  marks: [],
                  ignoreSelection: true,
                  key: `task-badges:${priority}:${deadline ?? ""}:${checked}:${tags.join(",")}`,
                }),
              );
            });
            return DecorationSet.create(state.doc, decorations);
          },
        },
      }),
      new Plugin({
        key: new PluginKey("customTaskItemId"),
        appendTransaction: (transactions, _oldState, newState) => {
          if (!transactions.some((tr) => tr.docChanged)) return null;

          const tr = newState.tr;
          const seen = new Set<string>();
          let modified = false;

          newState.doc.descendants((node, pos) => {
            if (node.type.name !== typeName) return;
            const id: string | null = node.attrs.id;
            // missing OR duplicate (e.g. copy/paste) → give it a fresh id
            if (!id || seen.has(id)) {
              tr.setNodeMarkup(pos, undefined, {
                ...node.attrs,
                id: newId(),
              });
              modified = true;
            } else {
              seen.add(id);
            }
          });

          return modified ? tr : null;
        },
      }),
    ];
  },
});
