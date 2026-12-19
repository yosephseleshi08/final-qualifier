export const DRAG_MIME_CATEGORY = 'application/x-ridge-vault-category';
export const DRAG_MIME_FILE = 'application/x-ridge-vault-file';

export type DropPosition = 'before' | 'after';

export interface ActiveDragItem {
  type: 'category' | 'file';
  id: string;
  sourceCategoryId?: string;
}

export function isExternalFileDrag(dataTransfer: DataTransfer | null): boolean {
  if (!dataTransfer) return false;
  const types = Array.from(dataTransfer.types).map((t) => t.toLowerCase());
  const isInternal =
    types.includes(DRAG_MIME_CATEGORY) || types.includes(DRAG_MIME_FILE);
  return !isInternal && types.includes('files');
}

export function reorderByIds<T extends { id: string }>(
  items: T[],
  draggedId: string,
  targetId: string,
  position: DropPosition
): T[] {
  if (draggedId === targetId) return items;

  const draggedIdx = items.findIndex((item) => item.id === draggedId);
  const targetIdx = items.findIndex((item) => item.id === targetId);
  if (draggedIdx === -1 || targetIdx === -1) return items;

  const copy = [...items];
  const [moved] = copy.splice(draggedIdx, 1);

  const nextTargetIdx = copy.findIndex((item) => item.id === targetId);
  const insertAt = position === 'after' ? nextTargetIdx + 1 : nextTargetIdx;
  copy.splice(insertAt, 0, moved);

  return copy;
}

export function getVerticalDropPosition(
  clientY: number,
  rect: DOMRect
): DropPosition {
  const midpoint = rect.top + rect.height / 2;
  return clientY < midpoint ? 'before' : 'after';
}

export function getHorizontalDropPosition(
  clientX: number,
  rect: DOMRect
): DropPosition {
  const midpoint = rect.left + rect.width / 2;
  return clientX < midpoint ? 'before' : 'after';
}
