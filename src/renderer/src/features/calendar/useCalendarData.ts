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

/* The same real event is often cross-posted to two calendars (e.g. a school
   thing on both the family calendar and a kid's), so it shows up twice in the
   combined views. Collapse copies that share title + start + end + all-day into
   one chip, keeping a writable copy as the representative and merging the people
   assigned on each copy so no one drops off the dots. */
function collapseDuplicates(list: OccurrenceDto[]): OccurrenceDto[] {
  const groups = new Map<string, OccurrenceDto[]>()
  const order: string[] = []
  for (const o of list) {
    const k = `${o.title.trim().toLowerCase()}|${o.start}|${o.end}|${o.allDay ? 1 : 0}`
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
    if (g.length === 1) {
      out.push(g[0])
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
    const visible = collapseDuplicates(
      (occurrences ?? []).filter((o) => visibleWithFilters(o, hiddenPeople))
    )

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
