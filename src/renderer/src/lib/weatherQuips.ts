/* Short mission-control one-liners for the weather, keyed to conditions.
   Avengers / sci-fi action flavor: "grab a coat" becomes "Thermal layers
   advised." One is chosen by priority (storm beats cold beats clear), and a
   per-day seed rotates among the variants so it feels alive but stays stable
   through the day. */

interface QuipInput {
  temperature: number
  code: number
  isDay: boolean
  unit: 'f' | 'c'
}

const pick = (list: string[], seed: number): string => list[seed % list.length]

// stable small int from today's date, so the quip holds for the day
function daySeed(): number {
  const d = new Date()
  return d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()
}

export function weatherQuip({ temperature, code, isDay, unit }: QuipInput): string {
  const seed = daySeed()
  const f = unit === 'f'
  const cold = f ? temperature <= 38 : temperature <= 3
  const chilly = f ? temperature <= 54 : temperature <= 12
  const warm = f ? temperature >= 76 : temperature >= 24
  const hot = f ? temperature >= 88 : temperature >= 31

  // highest-priority condition wins
  if (code >= 95)
    return pick(
      ['Storm front inbound. Seek shelter.', 'Electrical activity detected. Stand clear.', 'Severe weather online. Take cover.'],
      seed
    )
  if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    return pick(
      ['Subzero protocol engaged. Full thermal gear.', 'Snowfall confirmed. Deploy the heavy layers.', 'Arctic conditions. Suit up, team.'],
      seed
    )
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82))
    return pick(
      ['Precipitation inbound. Deploy umbrella.', 'Rain on the scope. Grab a shell.', 'Wet systems active. Waterproofing advised.'],
      seed
    )
  if (code === 45 || code === 48)
    return pick(
      ['Visibility compromised. Navigate with care.', 'Fog bank detected. Low-vis protocol.', 'Sensors hazy out there. Eyes up.'],
      seed
    )
  if (cold)
    return pick(
      ['Temperature critical. Thermal layers advised.', 'It is cold out there, Commander. Grab a coat.', 'Heat signature low. Bundle up.'],
      seed
    )
  if (hot)
    return pick(
      ['Heat index elevated. Hydrate and deploy shades.', 'Solar output maxed. Shades on, stay cool.', 'Thermal warning. Water and shade recommended.'],
      seed
    )
  if (code === 0 && isDay)
    return pick(
      ['Clear skies. Solar glare high — shades recommended.', 'Zero cloud cover. Perfect visibility, bring shades.', 'Blue skies, all systems go. Wear shades.'],
      seed
    )
  if (warm)
    return pick(['Conditions optimal. Mission a go.', 'Pleasant out there. Proceed at will.', 'Ideal window. Make your move.'], seed)
  if (chilly)
    return pick(['Light chill in the air. Grab a layer.', 'A touch cool. A jacket should hold.', 'Mild cold front. Stay sharp.'], seed)
  return pick(['Conditions nominal. Carry on.', 'All systems steady out there.', 'Nothing on the scope. Proceed.'], seed)
}
