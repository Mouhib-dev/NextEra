import { useEffect } from 'react'

let lockCount = 0
let previousOverflow = ''

export function useBodyScrollLock(isLocked: boolean) {
  useEffect(() => {
    if (!isLocked) return
    if (lockCount === 0) previousOverflow = document.body.style.overflow
    lockCount += 1
    document.body.style.overflow = 'hidden'
    return () => {
      lockCount -= 1
      if (lockCount === 0) document.body.style.overflow = previousOverflow
    }
  }, [isLocked])
}
