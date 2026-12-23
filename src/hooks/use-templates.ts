import { useQueryClient } from "@tanstack/react-query";
import { useApi } from "@/hooks/use-api";
import { request } from "@/lib/api-client";
import { urls } from "@/lib/urls";
import type { IApi } from "@/lib/types";

export interface UserTemplate {
  id: string;
  name: string;
  createdAt: string;
}

const TEMPLATES_KEY = ["templates"] as const;

export function useTemplates() {
  return useApi<IApi<UserTemplate[]>>({
    url: urls.Templates,
    queryKey: TEMPLATES_KEY,
  });
}

export function useTemplateActions() {
  const queryClient = useQueryClient();

  const create = async (noteId: string, name: string) => {
    await request(urls.Templates, { method: "POST", body: { noteId, name } });
    await queryClient.invalidateQueries({ queryKey: TEMPLATES_KEY });
  };

  const remove = async (id: string) => {
    await request(urls.Template(id), { method: "DELETE" });
    await queryClient.invalidateQueries({ queryKey: TEMPLATES_KEY });
  };

  return { create, remove };
}
