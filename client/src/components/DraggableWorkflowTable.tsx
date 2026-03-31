import React, { useState } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Edit2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface DraggableItem {
  id: number;
  name: string;
  color?: string;
  leadsCount?: number;
  [key: string]: any;
}

interface DraggableWorkflowTableProps {
  items: DraggableItem[];
  onReorder: (items: DraggableItem[]) => void;
  onEdit: (item: DraggableItem) => void;
  onDelete: (item: DraggableItem) => void;
  columns: Array<{
    key: string;
    label: string;
    render?: (item: DraggableItem) => React.ReactNode;
  }>;
  showColor?: boolean;
}

function DraggableRow({ item, columns, showColor, onEdit, onDelete }: any) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: item.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const isInUse = item.leadsCount > 0;

  return (
    <TableRow
      ref={setNodeRef}
      style={style}
      className={isDragging ? "bg-gray-100" : ""}
    >
      <TableCell className="w-10">
        <button
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing p-1"
        >
          <GripVertical className="w-4 h-4 text-gray-400" />
        </button>
      </TableCell>
      {columns.map(col => (
        <TableCell key={col.key}>
          {col.render ? col.render(item) : item[col.key]}
        </TableCell>
      ))}
      <TableCell className="text-right space-x-2">
        <Button variant="outline" size="sm" onClick={() => onEdit(item)}>
          <Edit2 className="w-4 h-4" />
        </Button>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => onDelete(item)}
          disabled={isInUse}
          title={
            isInUse
              ? `Cannot delete - ${item.leadsCount} lead${item.leadsCount !== 1 ? "s" : ""} assigned`
              : ""
          }
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </TableCell>
    </TableRow>
  );
}

export function DraggableWorkflowTable({
  items,
  onReorder,
  onEdit,
  onDelete,
  columns,
  showColor = false,
}: DraggableWorkflowTableProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      distance: 8,
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = items.findIndex(item => item.id === active.id);
      const newIndex = items.findIndex(item => item.id === over.id);
      const newItems = arrayMove(items, oldIndex, newIndex);
      onReorder(newItems);
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10"></TableHead>
            {columns.map(col => (
              <TableHead key={col.key}>{col.label}</TableHead>
            ))}
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <SortableContext
            items={items.map(i => i.id)}
            strategy={verticalListSortingStrategy}
          >
            {items.map(item => (
              <DraggableRow
                key={item.id}
                item={item}
                columns={columns}
                showColor={showColor}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </SortableContext>
        </TableBody>
      </Table>
    </DndContext>
  );
}
