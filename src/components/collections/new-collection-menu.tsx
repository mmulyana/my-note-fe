import { useState, type ComponentProps, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { IconFolderPlus, IconPhotoPlus } from "@tabler/icons-react";
import { AddItemDialog } from "@/components/collections/add-item-dialog";
import { CollectionNameDialog } from "@/components/collections/collection-name-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UNSORTED, useCollectionActions } from "@/hooks/use-collections";

type NewCollectionMenuProps = Pick<
  ComponentProps<typeof DropdownMenuContent>,
  "side" | "align" | "sideOffset"
> & { children: ReactNode };

export function NewCollectionMenu({ children, align = "start", ...position }: NewCollectionMenuProps) {
  const navigate = useNavigate();
  const { create } = useCollectionActions();
  const [creating, setCreating] = useState(false);
  const [adding, setAdding] = useState(false);
  const [, , id, noteId] = useLocation().pathname.split("/");

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
        <DropdownMenuContent
          className="w-56"
          align={align}
          {...position}
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          <DropdownMenuItem onSelect={() => setCreating(true)}>
            <IconFolderPlus />
            New collection
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setAdding(true)}>
            <IconPhotoPlus />
            Add image or link
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AddItemDialog
        open={adding}
        onOpenChange={setAdding}
        defaultTarget={id && !noteId ? id : UNSORTED}
      />
      <CollectionNameDialog
        open={creating}
        onOpenChange={setCreating}
        title="New collection"
        submitLabel="Create"
        onSubmit={async (name) => {
          const created = await create(name);
          navigate(`/collections/${created.id}`);
        }}
      />
    </>
  );
}
