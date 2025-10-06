import axios from 'axios'

export type ActivityItem = {
  id: string
  title: string
  detail: string
  event_type: 'report' | 'visual' | 'sales' | 'approval' | 'rejection'
  timestamp: number
}

export async function listActivity(): Promise<ActivityItem[]> {
  const { data } = await axios.get<ActivityItem[]>('/api/activity')
  return data
}

export async function postActivity(payload: Omit<ActivityItem, 'id' | 'timestamp'>): Promise<ActivityItem> {
  const { data } = await axios.post<ActivityItem>('/api/activity', payload)
  return data
}






