"use client"

const CASHFREE_SCRIPT_URL = "https://sdk.cashfree.com/js/v3/cashfree.js"

type CashfreeCheckoutOptions = {
  paymentSessionId: string
  redirectTarget?: "_self" | "_blank" | "_modal"
  returnUrl?: string
}

type CashfreeInstance = {
  checkout: (options: CashfreeCheckoutOptions) => Promise<CashfreeCheckoutResult & {
    error?: { message?: string }
  }>
}

type CashfreeFactory = (options: { mode: "sandbox" | "production" }) => CashfreeInstance
export type CashfreeCheckoutResult = {
  redirect?: boolean
  paymentDetails?: unknown
}

declare global {
  interface Window {
    Cashfree?: CashfreeFactory
  }
}

let scriptPromise: Promise<void> | null = null

function loadCashfreeScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Cashfree checkout is only available in the browser."))
  }
  if (window.Cashfree) return Promise.resolve()
  if (!scriptPromise) {
    scriptPromise = new Promise<void>((resolve, reject) => {
      let script = document.querySelector<HTMLScriptElement>(
        `script[src="${CASHFREE_SCRIPT_URL}"]`
      )
      if (!script) {
        script = document.createElement("script")
        script.src = CASHFREE_SCRIPT_URL
        script.async = true
      }
      let timeoutId = 0
      const cleanup = () => {
        window.clearTimeout(timeoutId)
        script?.removeEventListener("load", handleLoad)
        script?.removeEventListener("error", handleError)
      }
      const handleLoad = () => {
        cleanup()
        if (window.Cashfree) {
          resolve()
        } else {
          script?.remove()
          reject(new Error("Cashfree checkout loaded but is unavailable. Try again."))
        }
      }
      const handleError = () => {
        cleanup()
        script?.remove()
        reject(new Error("Could not load Cashfree checkout. Check your connection and try again."))
      }
      script.addEventListener("load", handleLoad, { once: true })
      script.addEventListener("error", handleError, { once: true })
      timeoutId = window.setTimeout(handleError, 20000)
      if (!window.Cashfree && !script.isConnected) {
        document.body.appendChild(script)
      }
    }).catch((error: unknown) => {
      scriptPromise = null
      throw error
    })
  }
  return scriptPromise
}

export async function openCashfreeCheckout(params: {
  paymentSessionId: string
  mode: "sandbox" | "production"
}): Promise<CashfreeCheckoutResult> {
  await loadCashfreeScript()
  const factory = window.Cashfree
  if (!factory) throw new Error("Cashfree checkout is unavailable.")
  const cashfree = factory({ mode: params.mode })
  const result = await cashfree.checkout({
    paymentSessionId: params.paymentSessionId,
    redirectTarget: "_self",
  })
  if (result?.error?.message) {
    throw new Error(result.error.message)
  }
  return {
    redirect: result?.redirect,
    paymentDetails: result?.paymentDetails,
  }
}
