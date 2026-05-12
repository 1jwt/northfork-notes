"use client"

import React, { useState, useEffect, useRef, useCallback } from "react"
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
  Layers,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Block } from "@/lib/types"

// Re-export the Block type so other files can import from here if needed
export type { Block }

// Define the Props the component receives
interface BlockComponentProps {
  block: Block
  index: number
  onUpdate: (updates: Partial<Block>) => void
  onDelete: () => void
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>, currentContent: string) => void
  onDragStart: () => void
}

export function BlockComponent({
  block,
  index,
  onUpdate,
  onDelete,
  onKeyDown,
  onDragStart,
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

  const handleInput = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setLocalContent(e.target.value)
  }, [])

  const handleKeyDownInternal = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Force an immediate save when Enter is pressed so text doesn't vanish
    if (e.key === "Enter" && !e.shiftKey) {
      onUpdate({ content: localContent })
    }

    // Run the original onKeyDown from page.tsx to create the new line
    onKeyDown(e, localContent)
  }, [localContent, onUpdate, onKeyDown])

  const handleBlur = useCallback(() => {
    // Save immediately if the user clicks away
    if (localContent !== block.content) {
      onUpdate({ content: localContent })
    }
  }, [localContent, block.content, onUpdate])

  const handleCheckboxChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdate({ checked: e.target.checked })
  }, [onUpdate])

  const handleTypeChange = useCallback((newType: Block["type"]) => {
    onUpdate({ type: newType })
  }, [onUpdate])

  const handleTableUpdate = useCallback((newData: string[][]) => {
    onUpdate({ tableData: newData })
  }, [onUpdate])

  // --- RENDER HELPERS ---

  const renderTextarea = (placeholder: string, className: string, rows: number = 1) => (
    <textarea
      ref={textareaRef}
      value={localContent}
      onChange={handleInput}
      onKeyDown={handleKeyDownInternal}
      onBlur={handleBlur}
      placeholder={placeholder}
      className={`w-full bg-transparent border-none outline-none resize-none placeholder:text-muted-foreground ${className}`}
      rows={rows}
    />
  )

  return (
    <div
      className="group flex items-start gap-1 py-1 px-2 -mx-2 rounded hover:bg-accent/50 transition-colors"
      data-block-id={block.id}
      draggable
      onDragStart={onDragStart}
    >
      {/* Controls */}
      <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity pt-1.5">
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
            <DropdownMenuItem onClick={() => handleTypeChange("paragraph")}>
              <Type className="w-4 h-4 mr-2" />
              Text
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleTypeChange("heading")}>
              <Heading1 className="w-4 h-4 mr-2" />
              Heading
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleTypeChange("todo")}>
              <ListTodo className="w-4 h-4 mr-2" />
              To-do
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleTypeChange("bullet")}>
              <List className="w-4 h-4 mr-2" />
              Bullet List
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleTypeChange("numbered")}>
              <ListOrdered className="w-4 h-4 mr-2" />
              Numbered List
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleTypeChange("code")}>
              <Code className="w-4 h-4 mr-2" />
              Code
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleTypeChange("table")}>
              <Table className="w-4 h-4 mr-2" />
              Table
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleTypeChange("section")}>
              <Layers className="w-4 h-4 mr-2" />
              Section
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Block Content */}
      <div className="flex-1 min-w-0">
        {block.type === "todo" && (
          <div className="flex items-start gap-2">
            <input
              type="checkbox"
              checked={block.checked || false}
              onChange={handleCheckboxChange}
              className="mt-2 h-4 w-4 rounded border-border"
            />
            {renderTextarea("To-do", `flex-1 p-1 ${block.checked ? "line-through text-muted-foreground" : ""}`)}
          </div>
        )}

        {block.type === "bullet" && (
          <div className="flex items-start gap-2">
            <span className="mt-1.5 text-muted-foreground">•</span>
            {renderTextarea("List item", "flex-1 p-1")}
          </div>
        )}

        {block.type === "numbered" && (
          <div className="flex items-start gap-2">
            <span className="mt-1.5 text-muted-foreground min-w-[1.5rem]">{index + 1}.</span>
            {renderTextarea("List item", "flex-1 p-1")}
          </div>
        )}

        {block.type === "heading" && renderTextarea("Heading", "text-3xl font-bold p-1")}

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

        {block.type === "paragraph" && renderTextarea("Type something...", "p-1")}

        {block.type === "section" && renderTextarea("Section name...", "text-base font-semibold p-1")}

        {block.type === "table" && (
          <TableBlock
            tableData={block.tableData || [["", ""], ["", ""]]}
            onUpdate={handleTableUpdate}
          />
        )}
      </div>

      {/* Delete Button */}
      <button
        onClick={onDelete}
        className="w-6 h-6 flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-destructive rounded opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity mt-1.5"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  )
}

// --- TABLE BLOCK COMPONENT ---

interface TableBlockProps {
  tableData: string[][]
  onUpdate: (data: string[][]) => void
}

function TableBlock({ tableData, onUpdate }: TableBlockProps) {
  const updateCell = useCallback((rowIndex: number, colIndex: number, value: string) => {
    const newData = tableData.map((row, i) =>
      i === rowIndex ? row.map((cell, j) => (j === colIndex ? value : cell)) : row
    )
    onUpdate(newData)
  }, [tableData, onUpdate])

  const addRow = useCallback(() => {
    const newRow = new Array(tableData[0]?.length || 2).fill("")
    onUpdate([...tableData, newRow])
  }, [tableData, onUpdate])

  const addColumn = useCallback(() => {
    const newData = tableData.map(row => [...row, ""])
    onUpdate(newData)
  }, [tableData, onUpdate])

  const deleteRow = useCallback((rowIndex: number) => {
    if (tableData.length <= 1) return
    const newData = tableData.filter((_, i) => i !== rowIndex)
    onUpdate(newData)
  }, [tableData, onUpdate])

  const deleteColumn = useCallback((colIndex: number) => {
    if ((tableData[0]?.length || 0) <= 1) return
    const newData = tableData.map(row => row.filter((_, j) => j !== colIndex))
    onUpdate(newData)
  }, [tableData, onUpdate])

  return (
    <div className="overflow-x-auto">
      <table className="border-collapse border border-border w-full">
        <tbody>
          {tableData.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, colIndex) => (
                <td key={colIndex} className="border border-border p-0">
                  <input
                    type="text"
                    value={cell}
                    onChange={(e) => updateCell(rowIndex, colIndex, e.target.value)}
                    className="w-full bg-transparent p-2 outline-none focus:bg-accent/50"
                    placeholder="..."
                  />
                </td>
              ))}
              <td className="border border-border p-1 w-8">
                <button
                  onClick={() => deleteRow(rowIndex)}
                  className="w-6 h-6 flex items-center justify-center text-muted-foreground hover:text-destructive rounded text-xs"
                  title="Delete row"
                >
                  ×
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex gap-2 mt-2">
        <button
          onClick={addRow}
          className="text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded hover:bg-accent"
        >
          + Row
        </button>
        <button
          onClick={addColumn}
          className="text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded hover:bg-accent"
        >
          + Column
        </button>
      </div>
    </div>
  )
}