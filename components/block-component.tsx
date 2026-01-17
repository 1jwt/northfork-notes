"use client"

import React, { useState, useEffect, useRef } from "react"
import { 
  GripVertical, 
  Plus, 
  Type, 
  Heading1, 
  ListTodo, 
  List, 
  ListOrdered, 
  Code, 
  Table, 
  Trash2, 
  X 
} from "lucide-react"
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"

// 1. Define what a Block looks like
export interface Block {
  id: string
  type: "paragraph" | "heading" | "todo" | "bullet" | "numbered" | "code" | "table"
  content: string
  checked?: boolean
  tableData?: string[][] 
  position: number
  page_id: string
}

// 2. Define the Props the component receives
interface BlockComponentProps {
  block: Block
  index: number
  onUpdate: (updates: Partial<Block>) => void
  onDelete: () => void
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>, currentContent: string) => void
  onDragStart: () => void
  onDragOver: (e: React.DragEvent) => void
}

export function BlockComponent({
  block,
  index,
  onUpdate,
  onDelete,
  onKeyDown,
  onDragStart,
  onDragOver,
}: BlockComponentProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  
  // Local state for smooth typing
  const [localContent, setLocalContent] = useState(block.content)

  // Auto-focus if the block is brand new
  useEffect(() => {
    if (textareaRef.current && block.content === "") {
      textareaRef.current.focus()
    }
  }, [])

  // Update local content if the block data changes (e.g., switching pages)
  useEffect(() => {
    setLocalContent(block.content)
  }, [block.content])

  // Debounce: Wait 1 second after typing stops before updating Supabase
  useEffect(() => {
    if (localContent === block.content) return

    const timer = setTimeout(() => {
      onUpdate({ content: localContent })
    }, 1000)

    return () => clearTimeout(timer)
  }, [localContent, block.content, onUpdate])

  // Auto-resize the textarea height
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"
      textareaRef.current.style.height = textareaRef.current.scrollHeight + "px"
    }
  }, [localContent])

  // --- HANDLERS ---

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setLocalContent(e.target.value)
  }

  const handleKeyDownInternal = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // 1. Force an immediate save when Enter is pressed so text doesn't vanish
    if (e.key === "Enter" && !e.shiftKey) {
      onUpdate({ content: localContent });
    }
    
    // 2. Run the original onKeyDown from page.tsx to create the new line
    onKeyDown(e, localContent);
  };

  const handleBlur = () => {
    // Save immediately if the user clicks away
    if (localContent !== block.content) {
      onUpdate({ content: localContent });
    }
  }

  return (
    <div
      className="group flex items-start gap-1 py-1 px-2 -mx-2 rounded hover:bg-accent/50 transition-colors"
      data-block-id={block.id}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
    >
      {/* Controls */}
      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity pt-1.5">
        <button className="w-6 h-6 flex items-center justify-center text-muted-foreground cursor-grab active:cursor-grabbing">
          <GripVertical className="w-4 h-4" />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="w-6 h-6 flex items-center justify-center text-muted-foreground hover:bg-accent rounded">
              <Plus className="w-4 h-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onClick={() => onUpdate({ type: "paragraph" })}><Type className="w-4 h-4 mr-2" />Text</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onUpdate({ type: "heading" })}><Heading1 className="w-4 h-4 mr-2" />Heading</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onUpdate({ type: "todo" })}><ListTodo className="w-4 h-4 mr-2" />To-do</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onUpdate({ type: "bullet" })}><List className="w-4 h-4 mr-2" />Bullet List</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onUpdate({ type: "numbered" })}><ListOrdered className="w-4 h-4 mr-2" />Numbered List</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onUpdate({ type: "code" })}><Code className="w-4 h-4 mr-2" />Code</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onUpdate({ type: "table", tableData: [["", ""],["", ""]] })}><Table className="w-4 h-4 mr-2" />Table</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Content Area */}
      <div className="flex-1 min-w-0">
        {block.type === "todo" && (
          <div className="flex gap-2 items-start">
            <input
              type="checkbox"
              checked={block.checked || false}
              onChange={(e) => onUpdate({ checked: e.target.checked })}
              className="mt-2 w-4 h-4 rounded border-input cursor-pointer"
            />
            <textarea
              ref={textareaRef}
              value={localContent}
              onChange={handleInput}
              onKeyDown={handleKeyDownInternal}
              onBlur={() => onUpdate({ content: localContent })}
              placeholder="To-do"
              className={`flex-1 bg-transparent border-none outline-none resize-none placeholder:text-muted-foreground p-1 ${
                block.checked ? "line-through text-muted-foreground" : ""
              }`}
              rows={1}
            />
          </div>
        )}

        {block.type === "bullet" && (
          <div className="flex gap-2 items-start">
            <span className="text-muted-foreground pt-2 select-none">•</span>
            <textarea
              ref={textareaRef}
              value={localContent}
              onChange={handleInput}
              onKeyDown={handleKeyDownInternal}
              onBlur={handleBlur}
              placeholder="List"
              className="flex-1 bg-transparent border-none outline-none resize-none placeholder:text-muted-foreground p-1"
              rows={1}
            />
          </div>
        )}

        {block.type === "numbered" && (
          <div className="flex gap-2 items-start">
            <span className="text-muted-foreground pt-2 select-none min-w-[20px]">{index + 1}.</span>
            <textarea
              ref={textareaRef}
              value={localContent}
              onChange={handleInput}
              onKeyDown={handleKeyDownInternal}
              onBlur={handleBlur}
              placeholder="List"
              className="flex-1 bg-transparent border-none outline-none resize-none placeholder:text-muted-foreground p-1"
              rows={1}
            />
          </div>
        )}

        {block.type === "heading" && (
          <textarea
            ref={textareaRef}
            value={localContent}
            onChange={handleInput}
            onKeyDown={handleKeyDownInternal}
            onBlur={handleBlur}
            placeholder="Heading"
            className="w-full bg-transparent border-none outline-none resize-none text-3xl font-bold placeholder:text-muted-foreground p-1"
            rows={1}
          />
        )}

        {block.type === "code" && (
          <textarea
            ref={textareaRef}
            value={localContent}
            onChange={handleInput}
            onKeyDown={handleKeyDownInternal}
            onBlur={handleBlur}
            placeholder="Code"
            className="w-full bg-muted border-none outline-none resize-none font-mono text-sm placeholder:text-muted-foreground p-3 rounded"
            rows={3}
          />
        )}

        {block.type === "paragraph" && (
          <textarea
            ref={textareaRef}
            value={localContent}
            onChange={handleInput}
            onKeyDown={handleKeyDownInternal}
            onBlur={handleBlur}
            placeholder="Type something..."
            className="w-full bg-transparent border-none outline-none resize-none placeholder:text-muted-foreground p-1"
            rows={1}
          />
        )}

        {block.type === "table" && (
          <TableBlock
            tableData={block.tableData || [["", ""],["", ""]]}
            onUpdate={(newData) => onUpdate({ tableData: newData })}
          />
        )}
      </div>

      <button
        onClick={onDelete}
        className="w-6 h-6 flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-destructive rounded opacity-0 group-hover:opacity-100 transition-opacity mt-1.5"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  )
}

function TableBlock({ tableData, onUpdate }: { tableData: string[][]; onUpdate: (data: string[][]) => void }) {
  const updateCell = (rowIndex: number, colIndex: number, value: string) => {
    const newData = tableData.map((row, i) =>
      i === rowIndex ? row.map((cell, j) => (j === colIndex ? value : cell)) : row,
    )
    onUpdate(newData)
  }

  const addRow = () => onUpdate([...tableData, new Array(tableData[0].length).fill("")])
  const addColumn = () => onUpdate(tableData.map(row => [...row, ""]))

  return (
    <div className="py-2">
      <div className="border border-border rounded-md overflow-hidden">
        <table className="w-full border-collapse">
          <tbody>
            {tableData.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-b last:border-0">
                {row.map((cell, colIndex) => (
                  <td key={colIndex} className="border-r last:border-0 p-0">
                    <input
                      type="text"
                      value={cell}
                      onChange={(e) => updateCell(rowIndex, colIndex, e.target.value)}
                      className="w-full bg-transparent border-none outline-none p-2"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex gap-2 p-1 bg-muted/30">
          <Button variant="ghost" size="sm" onClick={addRow} className="h-6 text-[10px]">+ Row</Button>
          <Button variant="ghost" size="sm" onClick={addColumn} className="h-6 text-[10px]">+ Col</Button>
        </div>
      </div>
    </div>
  )
}