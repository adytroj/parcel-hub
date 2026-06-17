export interface Company {
  id: string
  name: string
  color: string
  contact_person: string | null
  phone: string | null
  email: string | null
  is_active: boolean
  created_at: string
}

export interface DropPoint {
  id: string
  name: string
  gps_lat: number | null
  gps_lng: number | null
  address: string | null
  shop_owner_name: string | null
  shop_owner_phone: string | null
  is_active: boolean
  created_at: string
}

export interface Employee {
  id: string
  auth_user_id: string
  email: string
  name: string
  role: 'admin' | 'caller' | 'scanner' | 'driver'
  phone: string | null
  is_active: boolean
  created_at: string
}

export interface Manifest {
  id: string
  company_id: string
  upload_date: string
  file_name: string | null
  total_parcels: number
  total_value: number
  status: 'active' | 'closed' | 'returned'
  uploaded_by: string | null
  created_at: string
}

export interface Parcel {
  id: string
  manifest_id: string
  company_id: string
  original_barcode: string
  expediteur_name: string | null
  expediteur_phone: string | null
  client_name: string | null
  client_phone: string | null
  rough_location: string | null
  price: number
  description: string | null
  status: string
  assigned_drop_point_id: string | null
  bucket_id: string | null
  delivery_manifest_id: string | null
  holding_deadline: string | null
  return_reason: string | null
  returned_to_company_at: string | null
  call_attempt_count: number
  last_called_at: string | null
  next_call_after: string | null
  hold_extended_until: string | null
  is_duplicate_flagged: boolean
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Client {
  id: string
  phone_number: string
  name: string | null
  preferred_drop_point_id: string | null
  total_orders: number
  total_delivered: number
  total_cancelled: number
  total_returned: number
  cancellation_rate: number
  tags: string[]
  notes: string | null
  last_called_at: string | null
  created_at: string
  updated_at: string
}

export interface ParcelStatusHistory {
  id: string
  parcel_id: string
  old_status: string | null
  new_status: string
  changed_by: string | null
  changed_at: string
  note: string | null
}

export interface CallLog {
  id: string
  parcel_id: string
  client_phone: string
  caller_id: string | null
  call_started_at: string
  call_duration_sec: number | null
  outcome: string | null
  note: string | null
}

export interface Bucket {
  id: string
  drop_point_id: string
  manifest_date: string
  is_return_bucket: boolean
  company_id: string | null
  label: string | null
  created_at: string
}

export interface DeliveryManifest {
  id: string
  driver_id: string | null
  drop_point_id: string
  delivery_date: string
  total_parcels: number
  total_value: number
  printed: boolean
  created_at: string
}

export interface ShopCommission {
  id: string
  drop_point_id: string
  week_start: string
  week_end: string
  parcels_delivered: number
  commission_rate: number
  total_commission: number
  is_paid: boolean
  paid_at: string | null
  created_at: string
}

export interface CompanyPayable {
  id: string
  company_id: string
  manifest_id: string
  total_cod_collected: number
  total_returns_value: number
  net_payable: number
  is_settled: boolean
  settled_at: string | null
  created_at: string
}

export interface Transaction {
  id: string
  drop_point_id: string
  transaction_date: string
  expected_amount: number
  collected_amount: number
  shortage: number
  commission_earned: number
  parcels_sold: number
  parcels_remaining: number
  collected_by: string | null
  is_settled: boolean
  settled_at: string | null
  notes: string | null
  created_at: string
}
