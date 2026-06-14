import { PropsWithChildren, useEffect } from 'react'
import { ensureCloudbaseInit } from '@/services/request'
import './app.scss'

function App({ children }: PropsWithChildren<unknown>) {
  useEffect(() => {
    ensureCloudbaseInit()
  }, [])

  return <>{children}</>
}

export default App
