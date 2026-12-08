import { useEffect, useState } from 'react'
import { msUntilMidnightInPrague, todayInPrague, yearInPrague } from './dates.js'

const HOUR = 60 * 60 * 1000

// "Today" in Prague that follows the clock. A tab or an installed app left open over midnight,
// woken from the background or restored from the back-forward cache shows the new day without
// a reload: browsers throttle or freeze timers there, so returning to the page re-reads the clock too.
export function useToday() {
  const [today, setToday] = useState(readToday)

  useEffect(() => {
    let timer
    const refresh = () => {
      const next = readToday()
      setToday((current) => (current.monthDay === next.monthDay && current.year === next.year ? current : next))
      clearTimeout(timer)
      timer = setTimeout(refresh, Math.min(msUntilMidnightInPrague(), HOUR))
    }
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }

    refresh()
    document.addEventListener('visibilitychange', refreshWhenVisible)
    window.addEventListener('pageshow', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
      window.removeEventListener('pageshow', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  return today
}

// today stays at "/" so that a reopened tab or app start follows the clock instead of a frozen date
export function dayPath(monthDay, today) {
  return monthDay === today.monthDay ? '/' : `/den/${monthDay}`
}

function readToday() {
  const now = new Date()
  return { monthDay: todayInPrague(now), year: yearInPrague(now) }
}
