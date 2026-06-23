export enum Role {
  Admin = 'admin',
  Driver = 'driver',
  Sorter = 'sorter',
  StorePartner = 'store_partner',
}

export function roleFromStorageValue(value: string): Role | undefined {
  return Object.values(Role).find((r) => r === value)
}

export interface Profile {
  id: string
  displayName: string
  role: Role
}

export const defaultProfiles: Profile[] = [
  { id: 'admin', displayName: 'Admin', role: Role.Admin },
  { id: 'driver', displayName: 'Driver', role: Role.Driver },
  { id: 'sorter', displayName: 'Sorter / Employee', role: Role.Sorter },
  { id: 'store_partner', displayName: 'Store Partner', role: Role.StorePartner },
]
