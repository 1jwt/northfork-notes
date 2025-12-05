"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Plus,
  FileText,
  Trash2,
  GripVertical,
  Type,
  Heading1,
  ListTodo,
  List,
  ListOrdered,
  Code,
  Search,
  Menu,
  X,
  Table,
} from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

interface Page {
  id: string
  title: string
  createdAt: number
  updatedAt: number
}

interface Block {
  id: string
  type: "paragraph" | "heading" | "todo" | "bullet" | "numbered" | "code" | "table"
  content: string
  checked?: boolean
  tableData?: string[][] // Store table data as 2D array
}

export default function NotesApp() {
  const [pages, setPages] = useState<Page[]>([])
  const [currentPageId, setCurrentPageId] = useState<string | null>(null)
  const [blocks, setBlocks] = useState<Block[]>([])
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [pageTitle, setPageTitle] = useState("")

  useEffect(() => {
    const saved = localStorage.getItem("notes-pages")
    if (saved) {
      const loadedPages = JSON.parse(saved)
      setPages(loadedPages)
      if (loadedPages.length > 0) {
        setCurrentPageId(loadedPages[0].id)
      }
    }
  }, [])

  useEffect(() => {
    if (currentPageId) {
      const savedBlocks = localStorage.getItem(`page-blocks-${currentPageId}`)
      if (savedBlocks) {
        setBlocks(JSON.parse(savedBlocks))
      } else {
        setBlocks([{ id: Date.now().toString(), type: "paragraph", content: "" }])
      }

      const page = pages.find((p) => p.id === currentPageId)
      setPageTitle(page?.title || "Untitled")
    }
  }, [currentPageId, pages])

  const savePages = (updatedPages: Page[]) => {
    localStorage.setItem("notes-pages", JSON.stringify(updatedPages))
    setPages(updatedPages)
  }

  const saveBlocks = (updatedBlocks: Block[]) => {
    if (!currentPageId) return
    localStorage.setItem(`page-blocks-${currentPageId}`, JSON.stringify(updatedBlocks))
    setBlocks(updatedBlocks)

    // Update page's updatedAt
    const updatedPages = pages.map((p) => (p.id === currentPageId ? { ...p, updatedAt: Date.now() } : p))
    savePages(updatedPages)
  }

  const updatePageTitle = (title: string) => {
    if (!currentPageId) return
    setPageTitle(title)
    const updatedPages = pages.map((p) =>
      p.id === currentPageId ? { ...p, title: title || "Untitled", updatedAt: Date.now() } : p,
    )
    savePages(updatedPages)
  }

  const createPage = () => {
    const newPage: Page = {
      id: Date.now().toString(),
      title: "Untitled",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    savePages([newPage, ...pages])
    setCurrentPageId(newPage.id)
  }

  const deletePage = (pageId: string) => {
    if (!confirm("Delete this page?")) return

    const updatedPages = pages.filter((p) => p.id !== pageId)
    savePages(updatedPages)
    localStorage.removeItem(`page-blocks-${pageId}`)

    if (currentPageId === pageId) {
      setCurrentPageId(updatedPages[0]?.id || null)
    }
  }

  const addBlock = (afterId?: string, type: Block["type"] = "paragraph") => {
    const newBlock: Block = {
      id: Date.now().toString(),
      type,
      content: "",
      checked: false,
      tableData:
        type === "table"
          ? [
              ["", "", ""],
              ["", "", ""],
              ["", "", ""],
            ]
          : undefined,
    }

    let updatedBlocks
    if (afterId) {
      const index = blocks.findIndex((b) => b.id === afterId)
      updatedBlocks = [...blocks]
      updatedBlocks.splice(index + 1, 0, newBlock)
    } else {
      updatedBlocks = [...blocks, newBlock]
    }

    saveBlocks(updatedBlocks)

    setTimeout(() => {
      const element = document.querySelector(`[data-block-id="${newBlock.id}"] textarea`)
      if (element) (element as HTMLTextAreaElement).focus()
    }, 10)
  }

  const updateBlock = (id: string, updates: Partial<Block>) => {
    const updatedBlocks = blocks.map((b) => (b.id === id ? { ...b, ...updates } : b))
    saveBlocks(updatedBlocks)
  }

  const deleteBlock = (id: string) => {
    if (blocks.length === 1) {
      saveBlocks([{ id: Date.now().toString(), type: "paragraph", content: "" }])
    } else {
      saveBlocks(blocks.filter((b) => b.id !== id))
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent, blockId: string) => {
    const block = blocks.find((b) => b.id === blockId)
    if (!block) return

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      const newType = ["bullet", "numbered", "todo"].includes(block.type) ? block.type : "paragraph"
      addBlock(blockId, newType)
    } else if (e.key === "Backspace" && block.content === "") {
      e.preventDefault()
      deleteBlock(blockId)
    }
  }

  const handleDragStart = (blockId: string) => {
    setDraggedBlockId(blockId)
  }

  const handleDragOver = (e: React.DragEvent, targetBlockId: string) => {
    e.preventDefault()
    if (!draggedBlockId || draggedBlockId === targetBlockId) return

    const draggedIndex = blocks.findIndex((b) => b.id === draggedBlockId)
    const targetIndex = blocks.findIndex((b) => b.id === targetBlockId)

    const newBlocks = [...blocks]
    const [draggedBlock] = newBlocks.splice(draggedIndex, 1)
    newBlocks.splice(targetIndex, 0, draggedBlock)

    saveBlocks(newBlocks)
  }

  const filteredPages = pages.filter((page) => page.title.toLowerCase().includes(searchQuery.toLowerCase()))

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "w-64" : "w-0"
        } border-r border-border bg-sidebar transition-all duration-200 flex flex-col overflow-hidden`}
      >
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h1 className="text-lg font-semibold text-sidebar-foreground">Notes</h1>
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-3 border-b border-border">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search pages..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-9 bg-background"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          <Button onClick={createPage} className="w-full justify-start mb-2 h-9" variant="ghost">
            <Plus className="w-4 h-4 mr-2" />
            New Page
          </Button>

          <div className="space-y-0.5">
            {filteredPages.map((page) => (
              <div
                key={page.id}
                className={`group flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer transition-colors ${
                  currentPageId === page.id ? "bg-accent text-accent-foreground" : "hover:bg-accent/50"
                }`}
                onClick={() => setCurrentPageId(page.id)}
              >
                <FileText className="w-4 h-4 flex-shrink-0 text-muted-foreground" />
                <span className="flex-1 truncate text-sm">{page.title}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-6 h-6 opacity-0 group-hover:opacity-100"
                  onClick={(e) => {
                    e.stopPropagation()
                    deletePage(page.id)
                  }}
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="h-14 border-b border-border flex items-center px-4 gap-2 bg-background">
          {!sidebarOpen && (
            <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)}>
              <Menu className="w-4 h-4" />
            </Button>
          )}
          {currentPageId && (
            <div className="flex-1 flex items-center gap-2">
              <FileText className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              <span className="text-sm text-muted-foreground truncate">{pageTitle}</span>
            </div>
          )}
        </div>

        {/* Editor */}
        <div className="flex-1 overflow-y-auto">
          {!currentPageId ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <FileText className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <h2 className="text-xl font-semibold mb-2">No page selected</h2>
                <p className="text-muted-foreground mb-4">Create a new page to get started</p>
                <Button onClick={createPage}>
                  <Plus className="w-4 h-4 mr-2" />
                  New Page
                </Button>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto px-8 py-16">
              {/* Page Title */}
              <Input
                value={pageTitle}
                onChange={(e) => updatePageTitle(e.target.value)}
                placeholder="Untitled"
                className="text-4xl font-bold border-none p-0 mb-4 focus-visible:ring-0 bg-transparent h-auto placeholder:text-muted-foreground/40"
              />

              {/* Blocks */}
              <div className="space-y-1">
                {blocks.map((block, index) => (
                  <BlockComponent
                    key={block.id}
                    block={block}
                    index={index}
                    onUpdate={(updates) => updateBlock(block.id, updates)}
                    onDelete={() => deleteBlock(block.id)}
                    onKeyDown={(e) => handleKeyDown(e, block.id)}
                    onDragStart={() => handleDragStart(block.id)}
                    onDragOver={(e) => handleDragOver(e, block.id)}
                  />
                ))}
              </div>

              <Button variant="ghost" onClick={() => addBlock()} className="mt-2 text-muted-foreground h-8">
                <Plus className="w-4 h-4 mr-2" />
                Add a block
              </Button>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

function BlockComponent({
  block,
  index,
  onUpdate,
  onDelete,
  onKeyDown,
  onDragStart,
  onDragOver,
}: {
  block: Block
  index: number
  onUpdate: (updates: Partial<Block>) => void
  onDelete: () => void
  onKeyDown: (e: React.KeyboardEvent) => void
  onDragStart: () => void
  onDragOver: (e: React.DragEvent) => void
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"
      textareaRef.current.style.height = textareaRef.current.scrollHeight + "px"
    }
  }, [block.content])

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onUpdate({ content: e.target.value })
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
        <button
          className="w-6 h-6 flex items-center justify-center text-muted-foreground hover:bg-accent rounded cursor-grab active:cursor-grabbing"
          draggable={false}
        >
          <GripVertical className="w-4 h-4" />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="w-6 h-6 flex items-center justify-center text-muted-foreground hover:bg-accent rounded">
              <Plus className="w-4 h-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onClick={() => onUpdate({ type: "paragraph" })}>
              <Type className="w-4 h-4 mr-2" />
              Text
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onUpdate({ type: "heading" })}>
              <Heading1 className="w-4 h-4 mr-2" />
              Heading
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onUpdate({ type: "todo" })}>
              <ListTodo className="w-4 h-4 mr-2" />
              To-do
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onUpdate({ type: "bullet" })}>
              <List className="w-4 h-4 mr-2" />
              Bullet List
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onUpdate({ type: "numbered" })}>
              <ListOrdered className="w-4 h-4 mr-2" />
              Numbered List
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onUpdate({ type: "code" })}>
              <Code className="w-4 h-4 mr-2" />
              Code
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() =>
                onUpdate({
                  type: "table",
                  tableData: [
                    ["", "", ""],
                    ["", "", ""],
                    ["", "", ""],
                  ],
                })
              }
            >
              <Table className="w-4 h-4 mr-2" />
              Table
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Content */}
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
              value={block.content}
              onChange={handleInput}
              onKeyDown={onKeyDown}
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
              value={block.content}
              onChange={handleInput}
              onKeyDown={onKeyDown}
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
              value={block.content}
              onChange={handleInput}
              onKeyDown={onKeyDown}
              placeholder="List"
              className="flex-1 bg-transparent border-none outline-none resize-none placeholder:text-muted-foreground p-1"
              rows={1}
            />
          </div>
        )}

        {block.type === "heading" && (
          <textarea
            ref={textareaRef}
            value={block.content}
            onChange={handleInput}
            onKeyDown={onKeyDown}
            placeholder="Heading"
            className="w-full bg-transparent border-none outline-none resize-none text-3xl font-bold placeholder:text-muted-foreground p-1"
            rows={1}
          />
        )}

        {block.type === "code" && (
          <textarea
            ref={textareaRef}
            value={block.content}
            onChange={handleInput}
            onKeyDown={onKeyDown}
            placeholder="Code"
            className="w-full bg-muted border-none outline-none resize-none font-mono text-sm placeholder:text-muted-foreground p-3 rounded"
            rows={3}
          />
        )}

        {block.type === "paragraph" && (
          <textarea
            ref={textareaRef}
            value={block.content}
            onChange={handleInput}
            onKeyDown={onKeyDown}
            placeholder="Type something..."
            className="w-full bg-transparent border-none outline-none resize-none placeholder:text-muted-foreground p-1"
            rows={1}
          />
        )}

        {block.type === "table" && (
          <TableBlock
            tableData={
              block.tableData || [
                ["", "", ""],
                ["", "", ""],
                ["", "", ""],
              ]
            }
            onUpdate={(newData) => onUpdate({ tableData: newData })}
          />
        )}
      </div>

      {/* Delete Button */}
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

  const addRow = () => {
    const newRow = new Array(tableData[0]?.length || 3).fill("")
    onUpdate([...tableData, newRow])
  }

  const addColumn = () => {
    const newData = tableData.map((row) => [...row, ""])
    onUpdate(newData)
  }

  const deleteRow = (rowIndex: number) => {
    if (tableData.length <= 1) return
    onUpdate(tableData.filter((_, i) => i !== rowIndex))
  }

  const deleteColumn = (colIndex: number) => {
    if (tableData[0]?.length <= 1) return
    onUpdate(tableData.map((row) => row.filter((_, i) => i !== colIndex)))
  }

  return (
    <div className="py-1">
      <div className="border border-border rounded-md overflow-hidden pt-6 relative">
        <table className="w-full">
          <thead>
            <tr className="bg-muted">
              {tableData[0]?.map((_, colIndex) => (
                <th key={colIndex} className="border-r border-border last:border-r-0 p-0 relative group">
                  <input
                    type="text"
                    value={tableData[0][colIndex]}
                    onChange={(e) => updateCell(0, colIndex, e.target.value)}
                    placeholder={`Header ${colIndex + 1}`}
                    className="w-full bg-transparent border-none outline-none p-2 font-semibold placeholder:text-muted-foreground placeholder:font-normal"
                  />
                  <button
                    onClick={() => deleteColumn(colIndex)}
                    className="absolute -top-6 right-1 w-5 h-5 flex items-center justify-center rounded bg-background border border-border text-muted-foreground hover:text-destructive hover:border-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Delete column"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tableData.slice(1).map((row, rowIndex) => (
              <tr key={rowIndex} className="group/row">
                {row.map((cell, colIndex) => (
                  <td key={colIndex} className="border-r border-t border-border last:border-r-0 p-0">
                    <input
                      type="text"
                      value={cell}
                      onChange={(e) => updateCell(rowIndex + 1, colIndex, e.target.value)}
                      placeholder={`Cell ${rowIndex + 1}-${colIndex + 1}`}
                      className="w-full bg-transparent border-none outline-none p-2 placeholder:text-muted-foreground"
                    />
                  </td>
                ))}
                <td className="border-t border-border p-0 w-8 relative">
                  <button
                    onClick={() => deleteRow(rowIndex + 1)}
                    className="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 w-5 h-5 flex items-center justify-center rounded bg-background border border-border text-muted-foreground hover:text-destructive hover:border-destructive opacity-0 group-hover/row:opacity-100 transition-opacity"
                    title="Delete row"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex gap-2 p-2 border-t border-border bg-muted/30">
          <Button variant="ghost" size="sm" onClick={addRow} className="h-7 text-xs">
            <Plus className="w-3 h-3 mr-1" />
            Add Row
          </Button>
          <Button variant="ghost" size="sm" onClick={addColumn} className="h-7 text-xs">
            <Plus className="w-3 h-3 mr-1" />
            Add Column
          </Button>
        </div>
      </div>
    </div>
  )
}
