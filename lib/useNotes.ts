// lib/useNotes.ts
import { useEffect, useState, useCallback } from 'react'
import { useUser, useAuth } from '@clerk/nextjs'
import { getSupabaseClient } from './supabase'
import type { Page, Block } from './types'

export function useNotes() {
  const { user, isLoaded } = useUser()
  const { getToken } = useAuth()
  const [pages, setPages] = useState<Page[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadPages = useCallback(async () => {
    if (!user) return
    try {
      setLoading(true)
      setError(null)
      const token = await getToken({ template: 'supabase' })
      const supabaseClient = getSupabaseClient(token)

      const { data, error: supabaseError } = await supabaseClient
        .from('pages')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false })

      if (supabaseError) {
        console.error('Error loading pages:', supabaseError)
        setError('Failed to load pages')
      } else {
        setPages(data || [])
      }
    } catch (err) {
      console.error('Unexpected fetch error:', err)
      setError('Something went wrong')
    } finally {
      setLoading(false)
    }
  }, [user, getToken])

  useEffect(() => {
    if (isLoaded) {
      if (user) {
        loadPages()
      } else {
        setLoading(false)
      }
    }
  }, [user, isLoaded, loadPages])

  const createPage = useCallback(async () => {
    if (!user) return null
    try {
      setError(null)
      const token = await getToken({ template: 'supabase' })
      const supabaseClient = getSupabaseClient(token)

      const { data, error: supabaseError } = await supabaseClient
        .from('pages')
        .insert({
          user_id: user.id,
          title: 'Untitled',
          icon: '📄'
        })
        .select()
        .single()

      if (supabaseError) {
        console.error('Error creating page:', supabaseError)
        setError('Failed to create page')
        return null
      }
      await loadPages()
      return data
    } catch (err) {
      console.error('Create page crash:', err)
      setError('Something went wrong')
      return null
    }
  }, [user, getToken, loadPages])

  const updatePage = useCallback(async (pageId: string, updates: Partial<Page>) => {
    try {
      setError(null)
      const token = await getToken({ template: 'supabase' })
      const supabaseClient = getSupabaseClient(token)

      const { error: supabaseError } = await supabaseClient
        .from('pages')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', pageId)

      if (supabaseError) {
        console.error('Error updating page:', supabaseError)
        setError('Failed to update page')
      } else {
        setPages(prev => prev.map(p => p.id === pageId ? { ...p, ...updates } : p))
      }
    } catch (err) {
      console.error('Update page crash:', err)
      setError('Something went wrong')
    }
  }, [getToken])

  const deletePage = useCallback(async (pageId: string) => {
    try {
      setError(null)
      const token = await getToken({ template: 'supabase' })
      const supabaseClient = getSupabaseClient(token)

      const { error: supabaseError } = await supabaseClient
        .from('pages')
        .delete()
        .eq('id', pageId)

      if (supabaseError) {
        console.error('Error deleting page:', supabaseError)
        setError('Failed to delete page')
      } else {
        setPages(prev => prev.filter(p => p.id !== pageId))
      }
    } catch (err) {
      console.error('Delete page crash:', err)
      setError('Something went wrong')
    }
  }, [getToken])

  return {
    pages,
    loading,
    error,
    createPage,
    updatePage,
    deletePage,
    refetch: loadPages
  }
}

export function useBlocks(pageId: string | null) {
  const { getToken } = useAuth()
  const [blocks, setBlocks] = useState<Block[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadBlocks = useCallback(async () => {
    if (!pageId) return
    try {
      setLoading(true)
      setError(null)
      const token = await getToken({ template: 'supabase' })
      const supabaseClient = getSupabaseClient(token)

      const { data, error: supabaseError } = await supabaseClient
        .from('blocks')
        .select('*')
        .eq('page_id', pageId)
        .order('position', { ascending: true })

      if (supabaseError) {
        console.error('Error loading blocks:', supabaseError)
        setError('Failed to load blocks')
      } else {
        setBlocks(data || [])
      }
    } catch (err) {
      console.error('Load blocks crash:', err)
      setError('Something went wrong')
    } finally {
      setLoading(false)
    }
  }, [pageId, getToken])

  useEffect(() => {
    if (pageId) {
      loadBlocks()
    } else {
      setBlocks([])
      setLoading(false)
    }
  }, [pageId, loadBlocks])

  const createBlock = useCallback(async (block: Omit<Block, 'id'>) => {
    try {
      setError(null)
      const token = await getToken({ template: 'supabase' })
      const supabaseClient = getSupabaseClient(token)

      const { data, error: supabaseError } = await supabaseClient
        .from('blocks')
        .insert(block)
        .select()
        .single()

      if (supabaseError) {
        console.error('Error creating block:', supabaseError)
        setError('Failed to create block')
        return null
      }

      setBlocks(prev => [...prev, data])
      return data
    } catch (err) {
      console.error('Create block crash:', err)
      setError('Something went wrong')
      return null
    }
  }, [getToken])

  const updateBlock = useCallback(async (blockId: string, updates: Partial<Block>) => {
    try {
      setError(null)
      const token = await getToken({ template: 'supabase' })
      const supabaseClient = getSupabaseClient(token)

      const { error: supabaseError } = await supabaseClient
        .from('blocks')
        .update(updates)
        .eq('id', blockId)

      if (supabaseError) {
        console.error('Error updating block:', supabaseError)
        setError('Failed to update block')
      } else {
        setBlocks(prev => prev.map(b => b.id === blockId ? { ...b, ...updates } : b))
      }
    } catch (err) {
      console.error('Update block crash:', err)
      setError('Something went wrong')
    }
  }, [getToken])

  const deleteBlock = useCallback(async (blockId: string) => {
    try {
      setError(null)
      const token = await getToken({ template: 'supabase' })
      const supabaseClient = getSupabaseClient(token)

      const { error: supabaseError } = await supabaseClient
        .from('blocks')
        .delete()
        .eq('id', blockId)

      if (supabaseError) {
        console.error('Error deleting block:', supabaseError)
        setError('Failed to delete block')
      } else {
        setBlocks(prev => prev.filter(b => b.id !== blockId))
      }
    } catch (err) {
      console.error('Delete block crash:', err)
      setError('Something went wrong')
    }
  }, [getToken])

  const reorderBlocks = useCallback(async (newOrder: { id: string; position: number }[]) => {
    try {
      setError(null)
      const token = await getToken({ template: 'supabase' })
      const supabaseClient = getSupabaseClient(token)

      // Optimistically update the UI first
      setBlocks(prev => {
        const blockMap = new Map(prev.map(b => [b.id, b]))
        return newOrder
          .map(({ id, position }) => {
            const block = blockMap.get(id)
            if (block) {
              return { ...block, position }
            }
            return null
          })
          .filter((b): b is Block => b !== null)
          .sort((a, b) => a.position - b.position)
      })

      // Update each block's position in the database
      const updatePromises = newOrder.map(({ id, position }) =>
        supabaseClient
          .from('blocks')
          .update({ position })
          .eq('id', id)
      )

      const results = await Promise.all(updatePromises)

      // Check for any errors
      const hasError = results.some(result => result.error)
      if (hasError) {
        console.error('Error reordering blocks')
        setError('Failed to reorder blocks')
        // Reload blocks to get the correct order from database
        await loadBlocks()
      }
    } catch (err) {
      console.error('Reorder blocks crash:', err)
      setError('Something went wrong')
      await loadBlocks()
    }
  }, [getToken, loadBlocks])

  return {
    blocks,
    loading,
    error,
    createBlock,
    updateBlock,
    deleteBlock,
    reorderBlocks,
    refetch: loadBlocks
  }
}