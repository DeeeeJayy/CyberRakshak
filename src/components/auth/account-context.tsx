'use client'

import { createContext, useContext } from 'react'

const AccountContext = createContext(false)

export function AccountContextProvider({ children }: { children: React.ReactNode }) {
  return <AccountContext.Provider value={true}>{children}</AccountContext.Provider>
}

export function useHasAccountShell() {
  return useContext(AccountContext)
}
