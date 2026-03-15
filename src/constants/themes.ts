export interface Theme {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  bg: string;
  text: string;
}

export const THEMES: Theme[] = [
  { id: 'classic-red', name: 'Classic Red', primary: '#ef4444', secondary: '#18181b', accent: '#ffffff', bg: '#ffffff', text: '#18181b' },
  { id: 'ocean-blue', name: 'Ocean Blue', primary: '#3b82f6', secondary: '#1e3a8a', accent: '#60a5fa', bg: '#f8fafc', text: '#0f172a' },
  { id: 'emerald-forest', name: 'Emerald Forest', primary: '#10b981', secondary: '#064e3b', accent: '#34d399', bg: '#f0fdf4', text: '#064e3b' },
  { id: 'sunset-orange', name: 'Sunset Orange', primary: '#f97316', secondary: '#7c2d12', accent: '#fbbf24', bg: '#fff7ed', text: '#431407' },
  { id: 'royal-purple', name: 'Royal Purple', primary: '#8b5cf6', secondary: '#4c1d95', accent: '#a78bfa', bg: '#f5f3ff', text: '#1e1b4b' },
  { id: 'midnight-gold', name: 'Midnight Gold', primary: '#eab308', secondary: '#000000', accent: '#71717a', bg: '#09090b', text: '#fafafa' },
  { id: 'cyberpunk', name: 'Cyberpunk', primary: '#ec4899', secondary: '#4c1d95', accent: '#06b6d4', bg: '#0c0a09', text: '#f5f5f4' },
  { id: 'minimalist', name: 'Minimalist', primary: '#18181b', secondary: '#71717a', accent: '#e4e4e7', bg: '#ffffff', text: '#18181b' },
  { id: 'coffee', name: 'Coffee', primary: '#92400e', secondary: '#451a03', accent: '#d97706', bg: '#fffbeb', text: '#451a03' },
  { id: 'berry', name: 'Berry', primary: '#be123c', secondary: '#4c0519', accent: '#fb7185', bg: '#fff1f2', text: '#4c0519' },
  { id: 'slate', name: 'Slate', primary: '#475569', secondary: '#1e293b', accent: '#94a3b8', bg: '#f8fafc', text: '#0f172a' },
  { id: 'teal', name: 'Teal', primary: '#0d9488', secondary: '#134e4a', accent: '#2dd4bf', bg: '#f0fdfa', text: '#134e4a' },
  { id: 'volcano', name: 'Volcano', primary: '#dc2626', secondary: '#450a0a', accent: '#f97316', bg: '#fef2f2', text: '#450a0a' },
  { id: 'lavender', name: 'Lavender', primary: '#a855f7', secondary: '#581c87', accent: '#d8b4fe', bg: '#faf5ff', text: '#3b0764' },
  { id: 'minty', name: 'Minty', primary: '#22c55e', secondary: '#14532d', accent: '#86efac', bg: '#f0fdf4', text: '#14532d' },
  { id: 'rose', name: 'Rose', primary: '#e11d48', secondary: '#881337', accent: '#fda4af', bg: '#fff1f2', text: '#4c0519' },
  { id: 'industrial', name: 'Industrial', primary: '#f97316', secondary: '#334155', accent: '#94a3b8', bg: '#f1f5f9', text: '#0f172a' },
  { id: 'tropical', name: 'Tropical', primary: '#06b6d4', secondary: '#155e75', accent: '#facc15', bg: '#ecfeff', text: '#164e63' },
  { id: 'earth', name: 'Earth', primary: '#65a30d', secondary: '#365314', accent: '#a3e635', bg: '#f7fee7', text: '#1a2e05' },
  { id: 'electric', name: 'Electric', primary: '#2563eb', secondary: '#000000', accent: '#38bdf8', bg: '#ffffff', text: '#000000' },
];
