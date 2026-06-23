export interface Company {
  id: string
  name: string
  shortName: string
}

export const defaultCompanies: Company[] = [
  { id: 'droppex', name: 'DROPPEX SMART LOGISTICS', shortName: 'Droppex' },
  { id: 'company_x', name: 'Company X', shortName: 'Company X' },
]
