import { useState, type ComponentType, type SVGProps } from 'react'
import { DateTime } from 'luxon'
import { useWeather } from '../../api/hooks'
import { weatherQuip } from '../../lib/weatherQuips'
import { Dialog } from '../../components/ui'
import {
  CloudIcon,
  CloudSunIcon,
  FogIcon,
  MoonIcon,
  RainIcon,
  SnowIcon,
  StormIcon,
  SunIcon
} from '../../components/icons'

type Icon = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>

/** WMO weather code → icon */
export function weatherIcon(code: number, isDay: boolean): Icon {
  if (code === 0) return isDay ? SunIcon : MoonIcon
  if (code <= 2) return isDay ? CloudSunIcon : MoonIcon
  if (code === 3) return CloudIcon
  if (code === 45 || code === 48) return FogIcon
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return RainIcon
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return SnowIcon
  if (code >= 95) return StormIcon
  return CloudIcon
}

export function WeatherButton() {
  const { data: weather } = useWeather()
  const [open, setOpen] = useState(false)
  if (!weather) return null
  const Icon = weatherIcon(weather.code, weather.isDay)
  const quip = weatherQuip(weather)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="pressable flex items-center gap-3 rounded-2xl px-3 py-1.5 hover:bg-paper-deep/70"
        aria-label="Weather forecast"
      >
        <Icon size={34} className="shrink-0 text-ember-deep" />
        <span className="flex flex-col items-start leading-none">
          <span className="font-display text-3xl">{weather.temperature}°</span>
          {/* HUD readout — the sci-fi condition quip */}
          <span className="mt-1 max-w-[9rem] truncate font-mono text-[11px] tracking-wide text-ember-deep uppercase min-[1500px]:max-w-[14rem]">
            {quip}
          </span>
        </span>
        {/* the whole upcoming week, inline on wide displays; narrow falls back to the popup */}
        {weather.daily.length > 1 && (
          <span className="ml-1 hidden items-stretch gap-2.5 border-l border-ink-faint/30 pl-3 min-[1500px]:flex">
            {weather.daily.slice(1).map((d) => {
              const DayIcon = weatherIcon(d.code, true)
              return (
                <span key={d.date} className="flex flex-col items-center gap-0.5">
                  <span className="text-[10px] leading-none font-extrabold text-ink-faint uppercase">
                    {DateTime.fromISO(d.date).toFormat('ccc')}
                  </span>
                  <DayIcon size={17} className="text-ember-deep" />
                  <span className="text-[11px] leading-none font-bold">
                    {d.high}°<span className="text-ink-faint"> {d.low}°</span>
                  </span>
                </span>
              )
            })}
          </span>
        )}
      </button>

      <Dialog open={open} onClose={() => setOpen(false)} title={weather.label}>
        <div className="mb-4 flex items-center gap-3 rounded-2xl bg-paper-deep/50 px-4 py-3">
          <Icon size={30} className="shrink-0 text-ember-deep" />
          <span className="min-w-0">
            <span className="font-display text-2xl">{weather.temperature}°</span>
            <span className="mt-0.5 block font-mono text-sm tracking-wide text-ember-deep uppercase">{quip}</span>
          </span>
        </div>
        <div className="grid grid-cols-7 gap-2">
          {weather.daily.map((d, i) => {
            const DayIcon = weatherIcon(d.code, true)
            return (
              <div key={d.date} className="flex flex-col items-center gap-1.5 rounded-2xl bg-paper-deep/50 px-1 py-3">
                <span className="text-sm font-extrabold text-ink-faint uppercase">
                  {i === 0 ? 'Today' : DateTime.fromISO(d.date).toFormat('ccc')}
                </span>
                <DayIcon size={28} className="text-ember-deep" />
                <span className="text-lg font-bold">{d.high}°</span>
                <span className="text-base font-bold text-ink-faint">{d.low}°</span>
                {d.precipProb !== null && d.precipProb > 20 && (
                  <span className="text-xs font-extrabold text-[#0091FF]">{d.precipProb}%</span>
                )}
              </div>
            )
          })}
        </div>
        <p className="mt-4 text-center text-sm font-semibold text-ink-faint">
          Updated {DateTime.fromISO(weather.fetchedAt).toRelative()} · change location in Settings
        </p>
      </Dialog>
    </>
  )
}
