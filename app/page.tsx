"use client"

import { SignInButton, SignedIn, SignedOut, UserButton } from '@clerk/nextjs'
import { useUser } from '@clerk/nextjs'
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Plus, FileText, Trash2, Search, Menu, X } from "lucide-react"
import { useNotes, useBlocks } from "@/lib/useNotes"

// This is the only import you need for the blocks
import { BlockComponent, type Block } from "@/components/block-component"


// Define the Block interface so this file knows what a "Block" is


export default function NotesApp() {
  const { user, isLoaded } = useUser()
  const { pages, loading: pagesLoading, createPage, updatePage, deletePage } = useNotes()
  const [currentPageId, setCurrentPageId] = useState<string | null>(null)
  const { blocks, loading: blocksLoading, createBlock, updateBlock, deleteBlock } = useBlocks(currentPageId)
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [pageTitle, setPageTitle] = useState("")

  // Set first page as current when pages load
  useEffect(() => {
    if (pages.length > 0 && !currentPageId) {
      setCurrentPageId(pages[0].id)
    }
  }, [pages])

  // Update page title when current page changes
  useEffect(() => {
    if (currentPageId) {
      const page = pages.find((p) => p.id === currentPageId)
      setPageTitle(page?.title || "Untitled")
    }
  }, [currentPageId, pages])

  const updatePageTitle = async (title: string) => {
    if (!currentPageId) return
    setPageTitle(title)
    await updatePage(currentPageId, { title: title || "Untitled" })
  }

  const handleCreatePage = async () => {
        
    const newPage = await createPage()
    if (newPage) {
      setCurrentPageId(newPage.id)
    }
  }

  const handleDeletePage = async (pageId: string) => {
    if (!confirm("Delete this page?")) return
    
    // Find what page to switch to BEFORE deleting
    const remainingPages = pages.filter((p) => p.id !== pageId)
    const nextVisiblePage = remainingPages[0]?.id || null

    await deletePage(pageId)

    if (currentPageId === pageId) {
      setCurrentPageId(nextVisiblePage)
    }
  }

  const addBlock = async (afterId?: string, type: Block["type"] = "paragraph") => {
    if (!currentPageId) return

    const position = afterId 
      ? (blocks.find(b => b.id === afterId)?.position || 0) + 1
      : blocks.length

    const newBlock = {
      page_id: currentPageId,
      type,
      content: "",
      checked: false,
      position
    }

    // We no longer need document.querySelector here. 
    // The BlockComponent handles focus internally now.
    await createBlock(newBlock)
  }

  const handleUpdateBlock = async (id: string, updates: Partial<Block>) => {
    await updateBlock(id, updates)
  }

  const handleDeleteBlock = async (id: string) => {
    if (blocks.length === 1) {
      await updateBlock(id, { content: "", type: "paragraph" })
    } else {
      await deleteBlock(id)
    }
  }

  const handleKeyDown = async (e: React.KeyboardEvent, blockId: string) => {
    const block = blocks.find((b) => b.id === blockId)
    if (!block) return

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      const newType = (["bullet", "numbered", "todo"].includes(block.type) ? block.type : "paragraph") as Block["type"]
      await addBlock(blockId, newType)
    } else if (e.key === "Backspace" && block.content === "") {
      e.preventDefault()
      await handleDeleteBlock(blockId)
    }
  }

  const handleDragStart = (blockId: string) => {
    setDraggedBlockId(blockId)
  }

  const handleDragOver = async (e: React.DragEvent, targetBlockId: string) => {
    e.preventDefault()
    if (!draggedBlockId || draggedBlockId === targetBlockId) return

    const draggedIndex = blocks.findIndex((b) => b.id === draggedBlockId)
    const targetIndex = blocks.findIndex((b) => b.id === targetBlockId)

    const draggedBlock = blocks[draggedIndex]
    const targetBlock = blocks[targetIndex]

    await updateBlock(draggedBlock.id, { position: targetBlock.position })
    await updateBlock(targetBlock.id, { position: draggedBlock.position })
  }

  const filteredPages = pages.filter((page) => page.title.toLowerCase().includes(searchQuery.toLowerCase()))

  // --- DIAGNOSTIC LOADING ---
  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-xl font-bold text-blue-500 animate-pulse">
          1. Waiting for Clerk (Authentication)...
        </p>
      </div>
    )
  }

  // If Clerk is loaded but there is NO user, show the Sign In page.
if (!user) {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-background text-center p-4">
      <h2 className="text-3xl font-bold mb-4">Northfork Notes</h2>
      <p className="text-muted-foreground mb-6 text-lg">Sign in to access your private notes.</p>
      <SignInButton mode="modal">
        <Button size="lg" className="px-8 py-6 text-lg">Sign In to Get Started</Button>
      </SignInButton>
    </div>
  )
}

// 3. If we HAVE a user, now check if Supabase is still fetching the notes
if (pagesLoading) {
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="text-center">
        <p className="text-xl font-bold text-green-500 animate-pulse">
          2. Clerk is Ready! Waiting for Supabase (Data)...
        </p>
        <p className="text-sm text-muted-foreground mt-2">
          Check your Supabase RLS and Table names.
        </p>
      </div>
    </div>
  )
}

// 4. Finally, show the app if we are logged in and data is loaded
return (
  <div className="flex h-screen bg-background">
    {/* ... rest of your Sidebar and Editor code ... */}

      {/* Sidebar */}
      <aside className={`${sidebarOpen ? "w-64" : "w-0"} border-r border-border bg-sidebar transition-all duration-200 flex flex-col overflow-hidden`}>
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h1 className="text-lg font-semibold">Notes</h1>
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-3 border-b border-border">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search pages..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-9"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          <Button onClick={handleCreatePage} className="w-full justify-start mb-2 h-9" variant="ghost">
            <Plus className="w-4 h-4 mr-2" />
            New Page
          </Button>

          <div className="space-y-0.5">
            {filteredPages.map((page) => (
              <div
                key={page.id}
                className={`group flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer ${currentPageId === page.id ? "bg-accent" : "hover:bg-accent/50"}`}
                onClick={() => setCurrentPageId(page.id)}
              >
                <FileText className="w-4 h-4 flex-shrink-0 text-muted-foreground" />
                <span className="flex-1 truncate text-sm">{page.title}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-6 h-6 opacity-0 group-hover:opacity-100"
                  onClick={(e) => { e.stopPropagation(); handleDeletePage(page.id); }}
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
        <div className="h-14 border-b border-border flex items-center px-4 gap-2">
          {!sidebarOpen && (
            <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)}>
              <Menu className="w-4 h-4" />
            </Button>
          )}
          {currentPageId && <span className="text-sm text-muted-foreground">{pageTitle}</span>}
        </div>

        <div className="flex-1 overflow-y-auto">
          {!currentPageId ? (
            <div className="flex flex-col items-center justify-center h-full">
              <FileText className="w-12 h-12 mb-4 text-muted-foreground" />
              <Button onClick={handleCreatePage}><Plus className="w-4 h-4 mr-2" />New Page</Button>
            </div>
          ) : blocksLoading ? (
            <div className="flex items-center justify-center h-full">Loading blocks...</div>
          ) : (
            <div className="max-w-3xl mx-auto px-8 py-16">
              <Input
                value={pageTitle}
                onChange={(e) => updatePageTitle(e.target.value)}
                placeholder="Untitled"
                className="text-4xl font-bold border-none p-0 mb-8 focus-visible:ring-0 bg-transparent h-auto"
              />

              <div className="space-y-1">
                {blocks.map((block: any, index) => (
                  <BlockComponent
                    key={block.id}
                    block={block}
                    index={index}
                    onUpdate={(updates: Partial<Block>) => handleUpdateBlock(block.id, updates)} // Added : Partial<Block>
                    onDelete={() => handleDeleteBlock(block.id)}
                    onKeyDown={(e: React.KeyboardEvent) => handleKeyDown(e, block.id)}           // Added : React.KeyboardEvent
                    onDragStart={() => handleDragStart(block.id)}
                    onDragOver={(e: React.DragEvent) => handleDragOver(e, block.id)}             // Added : React.DragEvent
                  />
                ))}
              </div>

              <Button variant="ghost" onClick={() => addBlock()} className="mt-4 text-muted-foreground">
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