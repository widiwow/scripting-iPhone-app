import type { ProfessionalHit } from '@/api/professionals';
export interface Pin { id: string; lat: number; lng: number; commune: string; items: ProfessionalHit[] }
export interface ProMapProps { pins: Pin[]; center: { lat: number; lng: number; name: string }; selected: string | null; onSelect: (id: string) => void }
