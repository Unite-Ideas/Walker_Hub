import { useMemo } from 'react'
import { DateTime } from 'luxon'
import { agendaRange, dayRange, monthGridRange, weekRange, type DateRange } from '@shared/dates'
import type { CalendarDto, OccurrenceDto, PersonDto } from '@shared/types'
import { useCalendars, useOccurrences, usePeople, useSettings } from '../../api/hooks'
import { useUi, ZONE } from '../../stores/uiStore'
import { visibleWithFilters } from '../../lib/colors'

export function useWeekStartsOn(): 0 | 1 {
  const { data: settings } = useSettings()
  return settings?.weekStartsOn ?? 0
}

export function useViewRange(): DateRange {
  const view = useUi((s) => s.view)
  const focusedDate = useUi((s) => s.focusedDate)
  const weekStartsOn = useWeekStartsOn()
  return useMemo(() => {
    switch (view) {
      case 'day':
        return dayRange(focusedDate, ZONE)
      case 'month':
        return monthGridRange(focusedDate, ZONE, weekStartsOn)
      case 'agenda':
        return agendaRange(focusedDate, ZONE)
      default:
        return weekRange(focusedDate, ZONE, weekStartsOn)
    }
  }, [view, focusedDate, weekStartsOn])
}

export interface CalendarData {
  occurrences: OccurrenceDto[]
  byDay: Map<string, OccurrenceDto[]>
  peopleById: Map<string, PersonDto>
  calendarsById: Map<string, CalendarDto>
  isLoading: boolean
}

/* Events synced from Google carry the person only as a "[name]" tag in the
   title (that's how the family-dashboard routine posts them), not as a real
   person link, so the header person filters have nothing to match. Bridge that
   here: when an occurrence has no assigned people, read a leading [name] /
   [name1/name2] tag and attach the matching family members. Display-only — the
   engine and DB are untouched — but it makes the person filters, the person
   colors, and the dots all work. */
function enrichPeople(list: OccurrenceDto[], nameToId: Map<string, string>): OccurrenceDto[] {
  if (nameToId.size === 0) return list
  return list.map((o) => {
    if (o.personIds.length > 0) return o
    const m = o.title.match(/^\s*\[([^\]]+)\]/)
    if (!m) return o
    const ids: string[] = []
    for (const part of m[1].split(/[/,&]|\band\b/i)) {
      const id = nameToId.get(part.trim().toLowerCase())
      if (id && !ids.includes(id)) ids.push(id)
    }
    return ids.length ? { ...o, personIds: ids } : o
  })
}

/* The same real event is often cross-posted to two calendars (e.g. a school
   thing on both the family calendar and a kid's), so it shows up twice. The two
   copies often differ in time, so match on title + local day + all-day, and
   only collapse a group that actually spans two or more calendars (so two
   genuinely distinct same-name events on one calendar are left alone). Keep a
   writable copy as the representative and merge everyone assigned across copies. */
function collapseDuplicates(list: OccurrenceDto[]): OccurrenceDto[] {
  const groups = new Map<string, OccurrenceDto[]>()
  const order: string[] = []
  for (const o of list) {
    const day = DateTime.fromISO(o.start, { zone: 'utc' }).setZone(ZONE).toISODate()
    const k = `${o.title.trim().toLowerCase()}|${day}|${o.allDay ? 1 : 0}`
    const g = groups.get(k)
    if (g) g.push(o)
    else {
      groups.set(k, [o])
      order.push(k)
    }
  }
  const out: OccurrenceDto[] = []
  for (const k of order) {
    const g = groups.get(k)!
    const calendarCount = new Set(g.map((o) => o.calendarId)).size
    if (g.length === 1 || calendarCount < 2) {
      out.push(...g)
      continue
    }
    // representative: prefer a writable copy, then the one carrying the most people
    const rep = [...g].sort(
      (a, b) => Number(a.readOnly) - Number(b.readOnly) || b.personIds.length - a.personIds.length
    )[0]
    const people: string[] = [...rep.personIds]
    for (const o of g) for (const pid of o.personIds) if (!people.includes(pid)) people.push(pid)
    out.push(people.length === rep.personIds.length ? rep : { ...rep, personIds: people })
  }
  return out
}

export function useCalendarData(range: DateRange): CalendarData {
  const { data: occurrences, isLoading } = useOccurrences(range)
  const { data: people } = usePeople()
  const { data: calendars } = useCalendars()
  const hiddenPeople = useUi((s) => s.hiddenPeople)

  return useMemo(() => {
    const peopleById = new Map((people ?? []).map((p) => [p.id, p]))
    const calendarsById = new Map((calendars ?? []).map((c) => [c.id, c]))
    const nameToId = new Map((people ?? []).map((p) => [p.name.trim().toLowerCase(), p.id]))
    const enriched = enrichPeople(occurrences ?? [], nameToId)
    const visible = collapseDuplicates(enriched.filter((o) => visibleWithFilters(o, hiddenPeople)))

    const byDay = new Map<string, OccurrenceDto[]>()
    for (const occ of visible) {
      const start = DateTime.fromISO(occ.start, { zone: 'utc' }).setZone(ZONE)
      let endDay = DateTime.fromISO(occ.end, { zone: 'utc' }).setZone(ZONE)
      if (endDay > start) endDay = endDay.minus({ milliseconds: 1 })
      let cursor = start.startOf('day')
      const last = endDay.startOf('day')
      while (cursor <= last) {
        const key = cursor.toISODate()!
        const arr = byDay.get(key) ?? []
        arr.push(occ)
        byDay.set(key, arr)
        cursor = cursor.plus({ days: 1 })
      }
    }
    // all-day events first within each day, then by start time
    for (const arr of byDay.values()) {
      arr.sort((a, b) => (a.allDay === b.allDay ? (a.start < b.start ? -1 : 1) : a.allDay ? -1 : 1))
    }
    return { occurrences: visible, byDay, peopleById, calendarsById, isLoading }
  }, [occurrences, people, calendars, hiddenPeople, isLoading])
}
