/* eslint-disable @typescript-eslint/no-unused-vars */
import 'react'

declare module 'react' {
  interface FormHTMLAttributes<T> {
    toolname?: string
    tooldescription?: string
  }

  interface InputHTMLAttributes<T> {
    toolparamdescription?: string
  }

  interface SelectHTMLAttributes<T> {
    toolparamdescription?: string
  }
}

export interface WebMCPSubmitEvent extends SubmitEvent {
  agentInvoked?: boolean
  respondWith?: (response: Promise<unknown> | unknown) => void
}
