const queues = new Map<string, Promise<void>>();
const localOnly = new Set<string>();
const discarded = new Set<string>();

// note: saves of one note run one at a time; a second save started while the first is still creating the note would create it twice
export function queueNoteTask(id: string, task: () => Promise<void>): Promise<void> {
  const next = (queues.get(id) ?? Promise.resolve()).then(task, task);
  queues.set(id, next);
  const clear = () => {
    if (queues.get(id) === next) queues.delete(id);
  };
  next.then(clear, clear);
  return next;
}

export const pendingNoteTasks = (id: string) => (queues.get(id) ?? Promise.resolve()).catch(() => {});

export const markLocalOnly = (id: string) => localOnly.add(id);
export const isLocalOnly = (id: string) => localOnly.has(id);
export const markCreated = (id: string) => localOnly.delete(id);

export const discardNote = (id: string) => discarded.add(id);
export const isDiscarded = (id: string) => discarded.has(id);
