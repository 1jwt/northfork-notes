// lib/types.ts
// Shared types used across the app

export interface Page {
  id: string
  user_id?: string
  title: string
  icon: string
  created_at: string
  updated_at: string
}

export interface Block {
  id: string
  page_id: string
  type: "paragraph" | "heading" | "todo" | "bullet" | "numbered" | "code" | "table" | "section"
  content: string
  checked?: boolean
  tableData?: string[][]
  position: number
  section_id?: string | null
}