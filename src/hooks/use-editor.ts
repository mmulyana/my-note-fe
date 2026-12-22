import { useEditor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { Markdown } from "@tiptap/markdown";
import { TaskList } from "@tiptap/extension-list";
import { Table, TableRow, TableHeader, TableCell } from "@tiptap/extension-table";
import { CustomTaskItem } from "../components/editor/extensions/custom-task-item";
import { CustomCodeBlock } from "../components/editor/extensions/code-block";
import { CustomImage } from "../components/editor/extensions/image";
import { LinkCard } from "../components/editor/extensions/link-card";
import { Reminder } from "../components/editor/extensions/reminder";
import { LabelTag } from "../components/editor/extensions/label-tag";
import { MarkdownPaste } from "../components/editor/extensions/markdown-paste";
import { TaskMetaCommand } from "../components/editor/extensions/task-meta-command";
import { NoteTitle } from "../components/editor/extensions/note-title";
import { BlockId } from "../components/editor/extensions/block-id";
import { Highlight } from "../components/editor/extensions/highlight";
import {
  SlashCommand,
  type SlashBridge,
} from "../components/editor/extensions/slash-command";

export function useDocumentEditor(
  initialContent: string | JSONContent,
  slashBridge: SlashBridge,
  labelBridge: SlashBridge,
  taskMetaBridge: SlashBridge,
  editable = true,
) {
  return useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false,
        // visible drop indicator while dragging blocks in both themes
        dropcursor: { color: "var(--accent)", width: 2 },
      }),
      CustomCodeBlock,
      TaskList,
      CustomTaskItem.configure({ nested: true }),
      CustomImage.configure({
        HTMLAttributes: { class: "rich-image" },
      }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      LinkCard,
      Reminder,
      LabelTag.configure({ bridge: labelBridge }),
      Markdown,
      MarkdownPaste,
      SlashCommand.configure({ bridge: slashBridge }),
      TaskMetaCommand.configure({ bridge: taskMetaBridge }),
      NoteTitle,
      BlockId,
      Highlight,
      Placeholder.configure({
        placeholder: "Write something, or type / for commands",
      }),
    ],
    content: initialContent,
    editable,
    immediatelyRender: false,
    editorProps: {
      // horizontal padding comes from the modal (.modal-pad); keep a min height
      attributes: {
        class: "rich-content min-h-[240px]",
        // no red squiggles from the browser's spell/grammar checker,
        // nor from Grammarly-style extensions that ignore spellcheck
        spellcheck: "false",
        "data-gramm": "false",
        "data-gramm_editor": "false",
        "data-enable-grammarly": "false",
      },
    },
  });
}
