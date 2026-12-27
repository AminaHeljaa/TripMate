export type ExpenseCategory = 'Smještaj' | 'Prevoz' | 'Hrana' | 'Aktivnosti' | 'Ostalo';

export type ItineraryStatus = 'Planirano' | 'Posjećeno';

export type PackingItemType = 'Oprema' | 'Zadatak';

export type PackingStatus = 'Čeka' | 'Spremno';

export interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  avatar_color: string;
  avatar_url?: string;
  cover_image?: string;
  created_at: string;
}

export interface Trip {
  id: number;
  title: string;
  destination: string;
  start_date: string;
  end_date: string;
  planned_budget: number;
  invite_code: string;
  created_by: number;
  cover_image?: string;
  cover_author?: string;
  cover_license?: string;
  cover_source_url?: string;
  members: User[];
}

export interface TripExpense {
  id: number;
  trip_id: number;
  title: string;
  amount: number;
  category: ExpenseCategory;
  expense_date: string;
  paid_by_user_id: number;
  is_settled: boolean;
}

export interface ItineraryItem {
  id: number;
  trip_id: number;
  day_number: number;
  activity_time: string;
  title: string;
  location: string;
  estimated_cost: number;
  status: ItineraryStatus;
}

export interface PackingTask {
  id: number;
  trip_id: number;
  title: string;
  item_type: PackingItemType;
  assigned_user_id: number | null;
  status: PackingStatus;
}

export interface DebtTransfer {
  id: string;
  fromUser: User;
  toUser: User;
  amount: number;
}

export interface TripSummary extends Trip {
  total_spent: number;
  packing_ready: number;
  packing_total: number;
}

export interface TripDashboardData {
  trip: Trip;
  expenses: TripExpense[];
  itinerary: ItineraryItem[];
  packing: PackingTask[];
  debts: DebtTransfer[];
  settlementsPending: boolean;
  userBalance: number;
  totalSpent: number;
}

export interface ProfileStats {
  tripsCount: number;
  destinationsCount: number;
  totalPaidByUser: number;
  totalTripSpending: number;
  trips: TripSummary[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}
