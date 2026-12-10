// ============================================================
// Tipos do Sistema de Gestão de Farmácia
// ============================================================
import React from 'react';

export interface Option {
  label: string;
  value: string;
  icon?: React.ComponentType<{ className?: string }>;
  withCount?: boolean;
}

export type UserRole = 'user' | 'admin' | 'pharmacist' | 'cashier' | 'manager' | 'deliverer';
export type ProductCategory = 'medicamento' | 'higiene' | 'cosmetico' | 'suplemento' | 'equipamento' | 'outro';
export type PaymentMethod = 'dinheiro' | 'cartao_credito' | 'cartao_debito' | 'pix' | 'crediario' | 'convenio' | 'cashback' | 'pontos';
export type SaleStatus = 'pendente' | 'concluida' | 'cancelada';
export type DeliveryStatus = 'pendente' | 'em_rota' | 'entregue' | 'cancelado';
export type OrderStatus = 'pendente' | 'aprovado' | 'recebido' | 'cancelado';
export type StockEntryType = 'nfe_xml' | 'nota_avulsa';
export type StockEntryStatus = 'rascunho' | 'confirmada' | 'cancelada';

export interface StockEntry {
  id: string;
  entry_number: string;
  entry_type: StockEntryType;
  supplier_id?: string;
  nfe_number?: string;
  nfe_series?: string;
  nfe_key?: string;
  nfe_date?: string;
  supplier_name_free?: string;
  supplier_cnpj_free?: string;
  subtotal: number;
  discount: number;
  freight: number;
  total: number;
  status: StockEntryStatus;
  notes?: string;
  xml_content?: string;
  branch_id?: string;
  created_by?: string;
  confirmed_at?: string;
  confirmed_by?: string;
  created_at: string;
  updated_at: string;
  supplier?: Supplier;
  items?: StockEntryItem[];
}

export interface StockEntryItem {
  id: string;
  entry_id: string;
  product_id?: string;
  product_name?: string;
  barcode?: string;
  quantity: number;
  unit_cost: number;
  total: number;
  batch_number?: string;
  expiry_date?: string;
  created_at: string;
  product?: Product;
}

export interface Profile {
  id: string;
  email?: string;
  phone?: string;
  full_name?: string;
  role: UserRole;
  branch_id?: string;
  commission_percent?: number;
  position?: string;
  hire_date?: string;
  cpf?: string;
  address?: string;
  address_number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Branch {
  id: string;
  name: string;
  cnpj?: string;
  address?: string;
  phone?: string;
  email?: string;
  responsible?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  name: string;
  cpf?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  birth_date?: string;
  points: number;
  cashback_balance: number;
  cashback_expiry?: string;
  credit_limit?: number;
  health_plan_id?: string;
  health_plan_number?: string;
  branch_id?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Supplier {
  id: string;
  name: string;
  cnpj?: string;
  phone?: string;
  email?: string;
  address?: string;
  contact_name?: string;
  branch_id?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface HealthPlan {
  id: string;
  name: string;
  cnpj?: string;
  phone?: string;
  coverage_percent: number;
  contact_name?: string;
  contact_email?: string;
  is_active: boolean;
  created_at: string;
}

export interface ProductGroup {
  id: string;
  name: string;
  commission_percent: number;
  description?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  product_count?: number;
}

export interface Product {
  id: string;
  name: string;
  barcode?: string;
  category: ProductCategory;
  group_id?: string;
  group?: ProductGroup;
  description?: string;
  price: number;
  cost_price?: number;
  stock_quantity: number;
  min_stock: number;
  supplier_id?: string;
  is_controlled: boolean;
  is_thermolabile: boolean;
  min_temperature?: number;
  max_temperature?: number;
  sold_by_weight: boolean;
  requires_prescription: boolean;
  expiry_date?: string;
  batch_number?: string;
  branch_id?: string;
  is_active: boolean;
  tax_benefit?: string;
  cclass_trib?: string;
  cbs_rate?: number;
  ibs_rate?: number;
  is_rate?: number;
  created_at: string;
  updated_at: string;
  supplier?: Supplier;
}

export interface Prescription {
  id: string;
  client_id?: string;
  doctor_name?: string;
  doctor_crm?: string;
  prescribed_products?: string;
  image_url?: string;
  notes?: string;
  branch_id?: string;
  created_by?: string;
  created_at: string;
  client?: Client;
}

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  discount: number;
  total: number;
  is_controlled: boolean;
  tax_benefit?: string;
  cclass_trib?: string;
  cbs_rate?: number;
  cbs_value?: number;
  ibs_rate?: number;
  ibs_value?: number;
  is_rate?: number;
  is_value?: number;
  created_at: string;
  product?: Product;
}

export interface Sale {
  id: string;
  sale_number: string;
  client_id?: string;
  seller_id?: string;
  branch_id?: string;
  payment_method: PaymentMethod;
  health_plan_id?: string;
  prescription_id?: string;
  subtotal: number;
  discount: number;
  total: number;
  points_earned: number;
  cashback_earned: number;
  cashback_used: number;
  points_used: number;
  status: SaleStatus;
  cancel_reason?: string;
  nfe_number?: string;
  nfe_xml_url?: string;
  sngpc_sent: boolean;
  tax_regime_year?: number;
  cbs_total?: number;
  ibs_total?: number;
  is_total?: number;
  delivery_id?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  client?: Client;
  seller?: Profile;
  items?: SaleItem[];
}

export interface CreditSale {
  id: string;
  sale_id: string;
  client_id: string;
  total_amount: number;
  installments: number;
  installment_amount: number;
  paid_amount: number;
  remaining_amount: number;
  due_date: string;
  status: string;
  branch_id?: string;
  created_at: string;
  updated_at: string;
  client?: Client;
  sale?: Sale;
}

export interface StockMovement {
  id: string;
  product_id: string;
  branch_id?: string;
  movement_type: string;
  quantity: number;
  reason?: string;
  reference_id?: string;
  reference_type?: string;
  created_by?: string;
  created_at: string;
  product?: Product;
}

export interface PurchaseOrder {
  id: string;
  order_number: string;
  supplier_id: string;
  branch_id?: string;
  status: OrderStatus;
  total: number;
  notes?: string;
  ordered_by?: string;
  received_by?: string;
  ordered_at: string;
  received_at?: string;
  created_at: string;
  updated_at: string;
  supplier?: Supplier;
  items?: PurchaseOrderItem[];
}

export interface PurchaseOrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  unit_cost: number;
  total: number;
  product?: Product;
}

export interface TemperatureReading {
  id: string;
  branch_id?: string;
  location: string;
  temperature: number;
  min_temp: number;
  max_temp: number;
  is_alert: boolean;
  recorded_by?: string;
  recorded_at: string;
}

export interface Invoice {
  id: string;
  sale_id?: string;
  invoice_number?: string;
  series?: string;
  access_key?: string;
  xml_url?: string;
  pdf_url?: string;
  status: string;
  issued_at?: string;
  branch_id?: string;
  created_at: string;
  sale?: Sale;
}

export interface SngpcEntry {
  id: string;
  sale_id?: string;
  product_id?: string;
  client_id?: string;
  prescription_id?: string;
  quantity: number;
  sent_at?: string;
  status: string;
  error_message?: string;
  branch_id?: string;
  created_at: string;
  product?: Product;
  client?: Client;
}

export interface LoyaltyRule {
  id: string;
  branch_id?: string;
  reais_per_point: number;
  points_per_discount: number;
  discount_value: number;
  is_active: boolean;
  created_at: string;
}

export interface CashbackRule {
  id: string;
  branch_id?: string;
  percent: number;
  validity_days: number;
  is_active: boolean;
  created_at: string;
}

export interface Delivery {
  id: string;
  sale_id?: string;
  client_id?: string;
  deliverer_id?: string;
  address: string;
  status: DeliveryStatus;
  delivery_address?: string;
  notes?: string;
  branch_id?: string;
  assigned_at?: string;
  delivered_at?: string;
  created_at: string;
  updated_at: string;
  client?: Client;
  deliverer?: Profile;
  sale?: Sale;
}

export interface Campaign {
  id: string;
  name: string;
  description?: string;
  discount_percent?: number;
  discount_value?: number;
  start_date: string;
  end_date: string;
  status: string;
  target_segment?: string;
  is_active: boolean;
  branch_id?: string;
  created_by?: string;
  created_at: string;
}

export interface ManipulationFormula {
  id: string;
  name: string;
  components: string;
  preparation_method?: string;
  is_controlled: boolean;
  branch_id?: string;
  is_active: boolean;
  created_at: string;
}

export interface ManipulationOrder {
  id: string;
  client_id?: string;
  formula_id?: string;
  prescription_id?: string;
  quantity: number;
  status: string;
  delivery_date?: string;
  notes?: string;
  branch_id?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
  client?: Client;
  formula?: ManipulationFormula;
}

export interface TelemedicineAppointment {
  id: string;
  client_id?: string;
  doctor_name?: string;
  specialty?: string;
  appointment_date: string;
  appointment_time: string;
  scheduled_at: string;
  meeting_link?: string;
  status: string;
  prescription_id?: string;
  branch_id?: string;
  created_at: string;
  updated_at: string;
  client?: Client;
}

export interface Commission {
  id: string;
  seller_id: string;
  sale_id: string;
  sale_total: number;
  commission_percent: number;
  commission_value: number;
  period_month: number;
  period_year: number;
  is_paid: boolean;
  paid_at?: string;
  branch_id?: string;
  created_at: string;
  seller?: Profile;
}

export interface TimeclockEntry {
  id: string;
  employee_id: string;
  entry_type: string;
  recorded_at: string;
  branch_id?: string;
  notes?: string;
  employee?: Profile;
}

export interface PickupSchedule {
  id: string;
  client_id?: string;
  product_id?: string;
  scheduled_date: string;
  scheduled_time: string;
  status: string;
  notes?: string;
  branch_id?: string;
  created_at: string;
  updated_at: string;
  client?: Client;
  product?: Product;
}

export interface ReverseLogistic {
  id: string;
  client_id?: string;
  product_id?: string;
  return_reason: string;
  reason?: string;
  quantity: number;
  status: string;
  disposal_date?: string;
  disposal_method?: string;
  discarded_at?: string;
  received_by?: string;
  notes?: string;
  branch_id?: string;
  created_by?: string;
  created_at: string;
  client?: Client;
  product?: Product;
}

export interface TrainingModule {
  id: string;
  title: string;
  description?: string;
  content?: string;
  duration_hours?: number;
  duration_minutes?: number;
  is_active: boolean;
  created_by?: string;
  created_at: string;
}

export interface TrainingAssignment {
  id: string;
  module_id: string;
  employee_id: string;
  status: string;
  score?: number;
  completed_at?: string;
  assigned_at: string;
  module?: TrainingModule;
  employee?: Profile;
}

export interface ChatbotFaq {
  id: string;
  question: string;
  answer: string;
  category?: string;
  is_active: boolean;
  created_at: string;
}

export interface CatalogOrder {
  id: string;
  client_id?: string;
  items: unknown[];
  total: number;
  payment_method: PaymentMethod;
  delivery_type: string;
  address?: string;
  status: string;
  branch_id?: string;
  created_at: string;
  updated_at: string;
  client?: Client;
}

export interface SngpcCredential {
  id: string;
  branch_id?: string;
  login?: string;
  password_encrypted?: string;
  cnpj?: string;
  last_sync?: string;
  is_active: boolean;
  created_at: string;
}

export interface IntegrationSetting {
  id: string;
  branch_id?: string;
  integration_type: string;
  config: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClientSegment {
  id: string;
  name: string;
  criteria: Record<string, unknown>;
  branch_id?: string;
  created_at: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  unit_price: number;
  discount: number;
  total: number;
}

export interface DashboardStats {
  salesToday: number;
  salesCount: number;
  lowStockCount: number;
  expiringCount: number;
  openCreditCount: number;
  pendingDeliveries: number;
  temperatureAlerts: number;
}

// Aliases para compatibilidade com nomes usados nas páginas
export type TelemedicineConsultation = TelemedicineAppointment;
export type TimeClock = TimeclockEntry;
