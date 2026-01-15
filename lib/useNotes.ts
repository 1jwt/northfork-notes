import { useEffect, useState } from 'react'
import { useUser, useAuth } from '@clerk/nextjs'
import { getSupabaseClient } from './supabase'

interface Page {
  id: string
  title: string
  icon: string
  created_at: string
  updated_at: string
}

interface Block {
  id: string
  page_id: string
  type: string
  content: string
  checked: boolean
  position: number
}

export function useNotes() {
  const { user, isLoaded } = useUser()
  const { getToken } = useAuth() // Get the token tool from Clerk
  const [pages, setPages] = useState<Page[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isLoaded) {
      if (user) {
        loadPages()
      } else {
        setLoading(false)
      }
    }
  }, [user, isLoaded])

  const loadPages = async () => {
    if (!user) return
    try {
      setLoading(true)
      const token = await getToken()
      const supabaseClient = getSupabaseClient(token)

      const { data, error } = await supabaseClient
        .from('pages')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false })

      if (error) {
        console.error('Error loading pages:', error)
      } else {
        setPages(data || [])
      }
    } catch (err) {
      console.error('Unexpected fetch error:', err)
    } finally {
      setLoading(false)
    }
  }

  const createPage = async () => {
    if (!user) return null
    try {
      const token = await getToken({ template: 'supabase' })
      const supabaseClient = getSupabaseClient(token)

      const { data, error } = await supabaseClient
        .from('pages')
        .insert({
          user_id: user.id,
          title: 'Untitled',
          icon: '📄'
        })
        .select()
        .single()

      if (error) {
        console.error('Error creating page:', error)
        alert("Supabase Error: " + error.message)
        return null
      }
      await loadPages()
      return data
    } catch (err) {
      console.error('Create page crash:', err)
      return null
    }
  }

  const updatePage = async (pageId: string, updates: Partial<Page>) => {
    try {
      const token = await getToken({ template: 'supabase' })
      const supabaseClient = getSupabaseClient(token)

      const { error } = await supabaseClient
        .from('pages')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', pageId)

      if (error) {
        console.error('Error updating page:', error)
      } else {
        setPages(prev => prev.map(p => p.id === pageId ? { ...p, ...updates } : p))
      }
    } catch (err) {
      console.error('Update page crash:', err)
    }
  }

  const deletePage = async (pageId: string) => {
    try {
      const token = await getToken({ template: 'supabase' })
      const supabaseClient = getSupabaseClient(token)

      const { error } = await supabaseClient
        .from('pages')
        .delete()
        .eq('id', pageId)

      if (error) {
        console.error('Error deleting page:', error)
      } else {
        setPages(prev => prev.filter(p => p.id !== pageId))
      }
    } catch (err) {
      console.error('Delete page crash:', err)
    }
  }

  return {
    pages,
    loading,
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

  useEffect(() => {
    if (pageId) {
      loadBlocks()
    } else {
      setBlocks([])
      setLoading(false)
    }
  }, [pageId])

  const loadBlocks = async () => {
    if (!pageId) return
    try {
      setLoading(true)
      const token = await getToken({ template: 'supabase' })
      const supabaseClient = getSupabaseClient(token)

      const { data, error } = await supabaseClient
        .from('blocks')
        .select('*')
        .eq('page_id', pageId)
        .order('position', { ascending: true })

      if (error) {
        console.error('Error loading blocks:', error)
      } else {
        setBlocks(data || [])
      }
    } finally {
      setLoading(false)
    }
  }

  const createBlock = async (block: Omit<Block, 'id'>) => {
    try {
      const token = await getToken({ template: 'supabase' })
      const supabaseClient = getSupabaseClient(token)

      const { data, error } = await supabaseClient
        .from('blocks')
        .insert(block)
        .select()
        .single()

      if (error) {
        console.error('Error creating block:', error)
        return null
      }
      
      setBlocks(prev => [...prev, data]) 
      return data
    } catch (err) {
      console.error('Create block crash:', err)
      return null
    }
  }

  const updateBlock = async (blockId: string, updates: Partial<Block>) => {
    try {
      const token = await getToken({ template: 'supabase' })
      const supabaseClient = getSupabaseClient(token)

      const { error } = await supabaseClient
        .from('blocks')
        .update(updates)
        .eq('id', blockId)

      if (error) {
        console.error('Error updating block:', error)
      } else {
        setBlocks(prev => prev.map(b => b.id === blockId ? { ...b, ...updates } : b))
      }
    } catch (err) {
      console.error('Update block crash:', err)
    }
  }

  const deleteBlock = async (blockId: string) => {
    try {
      const token = await getToken({ template: 'supabase' })
      const supabaseClient = getSupabaseClient(token)

      const { error } = await supabaseClient
        .from('blocks')
        .delete()
        .eq('id', blockId)

      if (error) {
        console.error('Error deleting block:', error)
      } else {
        setBlocks(prev => prev.filter(b => b.id !== blockId))
      }
    } catch (err) {
      console.error('Delete block crash:', err)
    }
  }

  return {
    blocks,
    loading,
    createBlock,
    updateBlock,
    deleteBlock,
    refetch: loadBlocks
  }
}