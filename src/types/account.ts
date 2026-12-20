export type VerifiedSubscription = {
  startDate: string
  endDate: string
  status: 'active' | 'expired'
}

export type SubscriptionHistoryEntry = VerifiedSubscription & {
  id: string
}
