import { Extension } from "@tiptap/core";
import { PluginKey, type EditorState } from "@tiptap/pm/state";
import { Suggestion } from "@tiptap/suggestion";
import type { SlashBridge, SlashState } from "./slash-command";

export const TaskMetaPluginKey = new PluginKey("taskMetaCommand");

export function findTaskItemPos(state: EditorState, pos: number): number | null {
  const $pos = state.doc.resolve(pos);
  for (let d = $pos.depth; d > 0; d--) {
    if ($pos.node(d).type.name === "taskItem") return $pos.before(d);
  }
  return null;
}

export const TaskMetaCommand = Extension.create<{ bridge: SlashBridge | null }>({
  name: "taskMetaCommand",

  addOptions() {
    return { bridge: null };
  },

  addProseMirrorPlugins() {
    const { bridge } = this.options;
    return [
      Suggestion({
        editor: this.editor,
        pluginKey: TaskMetaPluginKey,
        char: "@",
        allow: ({ state, range }) =>
          !state.doc.resolve(range.from).parent.type.spec.code &&
          findTaskItemPos(state, range.from) !== null,
        command: () => {},
        render: () => {
          const sync = ({ query, range, clientRect }: SlashState) =>
            bridge?.open({ query, range, clientRect });
          return {
            onStart: sync,
            onUpdate: sync,
            onExit: () => bridge?.close(),
            onKeyDown: ({ event }) => bridge?.keyDown(event) ?? false,
          };
        },
      }),
    ];
  },
});
