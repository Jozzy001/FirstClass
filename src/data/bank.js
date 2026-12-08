// Pay-by-transfer details, shown on the Unlock page while Paystack is not switched on.
// EDIT THE FOUR LINES BELOW, save, then commit and push. Nothing else needs to change.
// If ACCOUNT_NUMBER is left empty, the Unlock page only shows the WhatsApp button.
export const BANK = {
  ACCOUNT_NUMBER: '8168334155',          // e.g. '0123456789' (10 digits)
  ACCOUNT_NAME: 'Odiase Joshua Osahenrumwen',            // exactly as your bank shows it
  BANK_NAME: 'OPay',               // e.g. 'Moniepoint' or 'OPay'
  PRICE_NGN: 2500,             // the price students pay
  WAS_PRICE_NGN: 5000,         // crossed-out "old price" for the offer. Set to 0 to hide it. Only keep it if you really will charge this later
  DAYS: 150                    // how long one payment lasts (150 days is about one semester)
}

export const bankReady = () => /^\d{10}$/.test(String(BANK.ACCOUNT_NUMBER).trim()) && !!BANK.ACCOUNT_NAME.trim() && !!BANK.BANK_NAME.trim()
