import { useEffect, useState } from 'react'

// Seat renders live outside the app build, served under /tambore/ next to it.
// /tambore/lugares.json lists the seats that have all three: preview, glide and 360°.
const root = `${import.meta.env.BASE_URL}tambore`
export const previewUrl = (id: string) => `${root}/vista/${id}.webp`
export const thumbnailUrl = (id: string) => `${root}/miniatura/${id}.webp`
export const glideUrl = (id: string) => `${root}/voo/${id}.mp4`
export const panoramaFolder = (id: string) => `${root}/360/${id}`
export const panoramaFaces = ['l', 'r', 'u', 'd', 'b', 'f']

type Listing = { seats: string[] }
let listing: Promise<Set<string>> | undefined

function loadListing() {
  listing ??= fetch(`${root}/lugares.json`, { cache: 'no-cache' })
    .then(response => response.ok ? response.json() as Promise<Listing> : { seats: [] })
    .then(({ seats }) => new Set(seats))
    .catch(() => new Set<string>())
  return listing
}

export function useSeatViews() {
  const [ready, setReady] = useState(new Set<string>())
  useEffect(() => {
    let active = true
    loadListing().then(seats => { if (active) setReady(seats) })
    return () => { active = false }
  }, [])
  return ready
}
