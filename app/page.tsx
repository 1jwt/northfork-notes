"use client"

import { SignInButton, UserButton } from '@clerk/nextjs'
import { useUser } from '@clerk/nextjs'
import { useState, useEffect, useCallback, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Plus, FileText, Trash2, Search, Menu, X, Loader2 } from "lucide-react"
import { useNotes, useBlocks } from "@/lib/useNotes"
import { BlockComponent } from "@/components/block-component"
import { Toaster, toast } from "sonner"
import type { Block } from "@/lib/types"

export default function NotesApp() {
  const { user, isLoaded } = useUser()
  const { pages, loading: pagesLoading, error: pagesError, createPage, updatePage, deletePage } = useNotes()
  const [currentPageId, setCurrentPageId] = useState<string | null>(null)
  const { blocks, loading: blocksLoading, error: blocksError, createBlock, updateBlock, deleteBlock, reorderBlocks } = useBlocks(currentPageId)
  const [draggedTopId, setDraggedTopId] = useState<string | null>(null)
  const [dragOverTopId, setDragOverTopId] = useState<string | null>(null)
  const [draggedChildId, setDraggedChildId] = useState<string | null>(null)
  const [dragOverChildId, setDragOverChildId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [sidebarOpen, setSidebarOpen] = useState(false) // Start closed on mobile
  const [pageTitle, setPageTitle] = useState("")
  const [isMobile, setIsMobile] = useState(false)

  // Top-level blocks (not inside a section), sorted by position
  const topLevelBlocks = useMemo(
    () => blocks.filter(b => !b.section_id).sort((a, b) => a.position - b.position),
    [blocks]
  )

  // Children grouped by their section's block id, sorted by position
  const blocksBySection = useMemo(() => {
    const map = new Map<string, Block[]>()
    blocks.filter(b => !!b.section_id).forEach(b => {
      const arr = map.get(b.section_id!) ?? []
      arr.push(b)
      map.set(b.section_id!, arr)
    })
    map.forEach((arr, key) => map.set(key, [...arr].sort((a, b) => a.position - b.position)))
    return map
  }, [blocks])

  // Detect mobile screen size
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
      // Auto-open sidebar on desktop, keep closed on mobile
      if (window.innerWidth >= 768) {
        setSidebarOpen(true)
      }
    }
    
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Close sidebar when selecting a page on mobile
  const handlePageSelect = useCallback((pageId: string) => {
    setCurrentPageId(pageId)
    if (isMobile) {
      setSidebarOpen(false)
    }
  }, [isMobile])

  // Show error toasts when errors occur
  useEffect(() => {
    if (pagesError) {
      toast.error(pagesError)
    }
  }, [pagesError])

  useEffect(() => {
    if (blocksError) {
      toast.error(blocksError)
    }
  }, [blocksError])

  // Set first page as current when pages load
  useEffect(() => {
    if (pages.length > 0 && !currentPageId) {
      setCurrentPageId(pages[0].id)
    }
  }, [pages, currentPageId])

  // Update page title when current page changes
  useEffect(() => {
    if (currentPageId) {
      const page = pages.find((p) => p.id === currentPageId)
      setPageTitle(page?.title || "Untitled")
    }
  }, [currentPageId, pages])

  // Filter pages based on search query
  const filteredPages = pages.filter((page) =>
    page.title.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // --- HANDLERS ---

  const updatePageTitle = useCallback(async (title: string) => {
    if (!currentPageId) return
    setPageTitle(title)
    await updatePage(currentPageId, { title: title || "Untitled" })
  }, [currentPageId, updatePage])

  const handleCreatePage = useCallback(async () => {
    const newPage = await createPage()
    if (newPage) {
      setCurrentPageId(newPage.id)
      if (isMobile) {
        setSidebarOpen(false)
      }
      toast.success("Page created")
    }
  }, [createPage, isMobile])

  const handleDeletePage = useCallback(async (pageId: string) => {
    if (!confirm("Delete this page?")) return

    // Find what page to switch to BEFORE deleting
    const remainingPages = pages.filter((p) => p.id !== pageId)
    const nextVisiblePage = remainingPages[0]?.id || null

    await deletePage(pageId)

    if (currentPageId === pageId) {
      setCurrentPageId(nextVisiblePage)
    }
    toast.success("Page deleted")
  }, [pages, currentPageId, deletePage])

  const addBlock = useCallback(async (
    afterId?: string,
    type: Block["type"] = "paragraph",
    sectionId?: string | null
  ) => {
    if (!currentPageId) return

    const peers = (sectionId
      ? blocks.filter(b => b.section_id === sectionId)
      : blocks.filter(b => !b.section_id)
    ).sort((a, b) => a.position - b.position)

    // Index in the sorted peer list where the new block should land
    const insertIdx = afterId
      ? peers.findIndex(b => b.id === afterId) + 1
      : peers.length

    // Shift every peer at or after the insert point up by 1 to make room
    await Promise.all(
      peers.map((b, i) => {
        const newPos = i >= insertIdx ? i + 1 : i
        return newPos !== b.position ? updateBlock(b.id, { position: newPos }) : Promise.resolve()
      })
    )

    await createBlock({
      page_id: currentPageId,
      type,
      content: "",
      checked: false,
      position: insertIdx,
      section_id: sectionId ?? null,
    })
  }, [currentPageId, blocks, updateBlock, createBlock])

  const handleBlockKeyDown = useCallback((blockId: string) => {
    return (e: React.KeyboardEvent<HTMLTextAreaElement>, currentContent: string) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault()
        const currentBlock = blocks.find(b => b.id === blockId)
        if (currentBlock?.type === "section") {
          // Enter on section header → add first child inside the section
          addBlock(undefined, "paragraph", blockId)
        } else {
          const continueType = (currentBlock?.type === "heading" || currentBlock?.type === "code")
            ? "paragraph"
            : currentBlock?.type ?? "paragraph"
          addBlock(blockId, continueType, currentBlock?.section_id ?? null)
        }
      }

      if (e.key === "Backspace" && currentContent === "") {
        e.preventDefault()
        const currentBlock = blocks.find(b => b.id === blockId)

        if (currentBlock?.section_id) {
          // Child block: focus prev sibling or section header
          const siblings = blocks
            .filter(b => b.section_id === currentBlock.section_id)
            .sort((a, b) => a.position - b.position)
          const sibIdx = siblings.findIndex(b => b.id === blockId)
          deleteBlock(blockId)
          setTimeout(() => {
            const focusId = sibIdx > 0 ? siblings[sibIdx - 1].id : currentBlock.section_id!
            const el = document.querySelector(`[data-block-id="${focusId}"] textarea`) as HTMLTextAreaElement
            el?.focus()
          }, 50)
        } else {
          // Top-level block
          const topLevel = blocks.filter(b => !b.section_id).sort((a, b) => a.position - b.position)
          const idx = topLevel.findIndex(b => b.id === blockId)
          if (idx > 0) {
            deleteBlock(blockId)
            setTimeout(() => {
              const prevEl = document.querySelector(`[data-block-id="${topLevel[idx - 1].id}"] textarea`) as HTMLTextAreaElement
              prevEl?.focus()
            }, 50)
          }
        }
      }
    }
  }, [blocks, addBlock, deleteBlock])

  // --- DRAG AND DROP HANDLERS ---

  const handleDragEnd = useCallback(() => {
    setDraggedTopId(null)
    setDragOverTopId(null)
    setDraggedChildId(null)
    setDragOverChildId(null)
  }, [])

  // --- LOADING STATES ---

  // 1. Waiting for Clerk to load
  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  // 2. Not logged in - show sign in
  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-background text-center p-4">
        <Toaster position="top-right" richColors />
        <h2 className="text-3xl font-bold mb-4">Northfork Notes</h2>
        <p className="text-muted-foreground mb-6 text-lg">Sign in to access your private notes.</p>
        <SignInButton mode="modal">
          <Button size="lg" className="px-8 py-6 text-lg">Sign In to Get Started</Button>
        </SignInButton>
      </div>
    )
  }

  // 3. Loading pages from Supabase
  if (pagesLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <Toaster position="top-right" richColors />
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          <p className="text-muted-foreground">Loading your notes...</p>
        </div>
      </div>
    )
  }

  // 4. Main app
  return (
    <div className="flex h-screen bg-background overflow-hidden" onDragEnd={handleDragEnd}>
      <Toaster position="top-right" richColors />

      {/* Mobile backdrop */}
      {isMobile && sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`
          ${isMobile ? 'fixed inset-y-0 left-0 z-50' : 'relative'}
          ${sidebarOpen ? 'w-72 md:w-64' : 'w-0'}
          border-r border-border bg-sidebar transition-all duration-200 flex flex-col overflow-hidden
        `}
      >
        <div className="p-4 border-b border-border flex items-center justify-between min-h-[57px]">
          <h1 className="text-lg font-semibold">Notes</h1>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setSidebarOpen(false)}
            className="h-10 w-10"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="p-3 border-b border-border">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search pages..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-11 text-base"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          <Button 
            onClick={handleCreatePage} 
            className="w-full justify-start mb-2 h-11 text-base" 
            variant="ghost"
          >
            <Plus className="w-5 h-5 mr-2" />
            New Page
          </Button>

          <div className="space-y-1">
            {filteredPages.map((page) => (
              <div
                key={page.id}
                className={`group flex items-center gap-2 px-3 py-3 rounded-md cursor-pointer ${
                  currentPageId === page.id ? "bg-accent" : "hover:bg-accent/50 active:bg-accent/70"
                }`}
                onClick={() => handlePageSelect(page.id)}
              >
                <span className="text-base">{page.icon}</span>
                <span className="flex-1 truncate text-base">{page.title}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-9 h-9 opacity-0 group-hover:opacity-100 md:w-7 md:h-7"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDeletePage(page.id)
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>

          {filteredPages.length === 0 && searchQuery && (
            <p className="text-sm text-muted-foreground text-center py-4">No pages found</p>
          )}

          {pages.length === 0 && !searchQuery && (
            <p className="text-sm text-muted-foreground text-center py-4">
              No pages yet. Create one to get started!
            </p>
          )}
        </div>

        {/* User button at bottom of sidebar */}
        <div className="p-3 border-t border-border">
          <UserButton afterSignOutUrl="/" />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Header */}
        <header className="h-14 min-h-[57px] border-b border-border flex items-center justify-between px-3 md:px-4 gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => setSidebarOpen(true)}
              className={`h-10 w-10 flex-shrink-0 ${sidebarOpen && !isMobile ? 'md:hidden' : ''}`}
            >
              <Menu className="w-5 h-5" />
            </Button>
            {currentPageId && (
              <input
                type="text"
                value={pageTitle}
                onChange={(e) => setPageTitle(e.target.value)}
                onBlur={(e) => updatePageTitle(e.target.value)}
                className="text-lg font-semibold bg-transparent border-none outline-none min-w-0 flex-1 truncate"
                placeholder="Untitled"
              />
            )}
          </div>
        </header>

        {/* Editor */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          {currentPageId ? (
            <div className="max-w-3xl mx-auto">
              {blocksLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <>
                  {blocks.length === 0 ? (
                    <div className="text-center py-12">
                      <p className="text-muted-foreground mb-4">This page is empty</p>
                      <Button onClick={() => addBlock()} variant="outline" className="h-11 px-6">
                        <Plus className="w-4 h-4 mr-2" />
                        Add a block
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {topLevelBlocks.map((block, topIndex) => {
                        const isSection = block.type === "section"
                        const sectionChildren = isSection ? (blocksBySection.get(block.id) ?? []) : []

                        return (
                          <div
                            key={block.id}
                            className={`${dragOverTopId === block.id ? 'border-t-2 border-primary' : ''} ${draggedTopId === block.id ? 'opacity-50' : ''}`}
                            onDragOver={(e) => {
                              if (!draggedTopId) return
                              e.preventDefault()
                              if (draggedTopId !== block.id) setDragOverTopId(block.id)
                            }}
                            onDragLeave={() => setDragOverTopId(null)}
                            onDrop={(e) => {
                              e.preventDefault()
                              if (!draggedTopId || draggedTopId === block.id) {
                                setDraggedTopId(null); setDragOverTopId(null); return
                              }
                              const di = topLevelBlocks.findIndex(b => b.id === draggedTopId)
                              const ti = topLevelBlocks.findIndex(b => b.id === block.id)
                              if (di !== -1 && ti !== -1) {
                                const next = [...topLevelBlocks]
                                const [moved] = next.splice(di, 1)
                                next.splice(ti, 0, moved)
                                reorderBlocks(next.map((b, i) => ({ id: b.id, position: i })))
                              }
                              setDraggedTopId(null); setDragOverTopId(null)
                            }}
                          >
                            {isSection ? (
                              <div className="border border-border rounded-lg overflow-hidden mb-1">
                                {/* Section header */}
                                <div className="bg-muted/40 border-b border-border">
                                  <BlockComponent
                                    block={block}
                                    index={topIndex}
                                    onUpdate={(updates) => updateBlock(block.id, updates)}
                                    onDelete={async () => {
                                      await Promise.all(sectionChildren.map(c => deleteBlock(c.id)))
                                      deleteBlock(block.id)
                                    }}
                                    onKeyDown={handleBlockKeyDown(block.id)}
                                    onDragStart={() => setDraggedTopId(block.id)}
                                  />
                                </div>

                                {/* Section children */}
                                <div className="p-2 space-y-1">
                                  {sectionChildren.map((child, childIndex) => (
                                    <div
                                      key={child.id}
                                      className={`${dragOverChildId === child.id ? 'border-t-2 border-primary' : ''} ${draggedChildId === child.id ? 'opacity-50' : ''}`}
                                      onDragOver={(e) => {
                                        if (!draggedChildId) return
                                        e.preventDefault()
                                        if (draggedChildId !== child.id) setDragOverChildId(child.id)
                                      }}
                                      onDragLeave={() => setDragOverChildId(null)}
                                      onDrop={(e) => {
                                        e.preventDefault()
                                        if (!draggedChildId || draggedChildId === child.id) {
                                          setDraggedChildId(null); setDragOverChildId(null); return
                                        }
                                        const di = sectionChildren.findIndex(b => b.id === draggedChildId)
                                        const ti = sectionChildren.findIndex(b => b.id === child.id)
                                        if (di !== -1 && ti !== -1) {
                                          const next = [...sectionChildren]
                                          const [moved] = next.splice(di, 1)
                                          next.splice(ti, 0, moved)
                                          reorderBlocks(next.map((b, i) => ({ id: b.id, position: i })))
                                        }
                                        setDraggedChildId(null); setDragOverChildId(null)
                                      }}
                                    >
                                      <BlockComponent
                                        block={child}
                                        index={childIndex}
                                        onUpdate={(updates) => updateBlock(child.id, updates)}
                                        onDelete={() => deleteBlock(child.id)}
                                        onKeyDown={handleBlockKeyDown(child.id)}
                                        onDragStart={() => setDraggedChildId(child.id)}
                                      />
                                    </div>
                                  ))}

                                  <Button
                                    onClick={() => addBlock(undefined, "paragraph", block.id)}
                                    variant="ghost"
                                    size="sm"
                                    className="text-muted-foreground h-8 text-xs w-full justify-start"
                                  >
                                    <Plus className="w-3 h-3 mr-1" />
                                    Add block
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <BlockComponent
                                block={block}
                                index={topIndex}
                                onUpdate={(updates) => updateBlock(block.id, updates)}
                                onDelete={() => deleteBlock(block.id)}
                                onKeyDown={handleBlockKeyDown(block.id)}
                                onDragStart={() => setDraggedTopId(block.id)}
                              />
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {/* Add block button at bottom */}
                  {blocks.length > 0 && (
                    <div className="mt-4 py-2">
                      <Button
                        onClick={() => addBlock()}
                        variant="ghost"
                        className="text-muted-foreground h-11"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Add a block
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center p-4">
                <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Select a page or create a new one</p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}