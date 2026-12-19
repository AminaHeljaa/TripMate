import type {
  DebtTransfer,
  ExpenseCategory,
  ItineraryItem,
  ItineraryStatus,
  PackingItemType,
  PackingStatus,
  PackingTask,
  ProfileStats,
  Trip,
  TripDashboardData,
  TripExpense,
  TripSummary,
  User,
} from '../types/models';


const SESSION_STORAGE_KEY = 'tripmate_auth_user_v1';
const TOKEN_STORAGE_KEY = 'tripmate_auth_token_v1';
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface AuthResponse {
  message: string;
  user: User;
  token: string;
}

async function request<T>(endpoint: string, method = 'GET', body?: object): Promise<T> {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const response = await fetch(API_BASE_URL + endpoint, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (response.status === 204) return undefined as T;
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || data.error || 'Došlo je do greške.');
  return data as T;
}

async function authRequest(endpoint: string, payload: object): Promise<User> {
  const data = await request<AuthResponse>(endpoint, 'POST', payload);
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(data.user));
  localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
  return data.user;
}

type TripInput = Pick<Trip, 'title' | 'destination' | 'start_date' | 'end_date' | 'planned_budget'> &
  Partial<Pick<Trip, 'cover_image' | 'cover_author' | 'cover_license' | 'cover_source_url'>>;

interface AuthResponse {
  message: string;
  user: User;
  token: string;
}

const DB_STORAGE_KEY = 'tripmate_db_v1';
const LEGACY_DEMO_KEYS = ['tripmate_demo_db_v2', 'tripmate_auth_user_v2'];
interface SettlementRecord {
  id: number;
  trip_id: number;
  from_user_id: number;
  to_user_id: number;
  amount: number;
}

interface MockDatabase {
  users: (User & { password: string })[];
  trips: Omit<Trip, 'members'>[];
  tripMembers: { trip_id: number; user_id: number }[];
  expenses: TripExpense[];
  itinerary: ItineraryItem[];
  packing: PackingTask[];
  settlements: SettlementRecord[];
}

const AVATAR_COLORS = ['#12C9B7', '#FF4D8D', '#FF9F43', '#6C4CF1', '#141136'];

function createInitialDatabase(): MockDatabase {
  return {
    users: [],
    trips: [],
    tripMembers: [],
    expenses: [],
    itinerary: [],
    packing: [],
    settlements: [],
  };
}

function clearLegacyDemoStorage(): void {
  try {
    for (const key of LEGACY_DEMO_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignoriši grešku pristupa skladištu
  }
}

clearLegacyDemoStorage();

function loadDatabase(): MockDatabase {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MockDatabase;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.trips)) {
        return {
          ...parsed,
          tripMembers: Array.isArray(parsed.tripMembers) ? parsed.tripMembers : [],
          expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
          itinerary: Array.isArray(parsed.itinerary) ? parsed.itinerary : [],
          packing: Array.isArray(parsed.packing) ? parsed.packing : [],
          settlements: Array.isArray(parsed.settlements) ? parsed.settlements : [],
        };
      }
    }
  } catch {
    // Fallback na praznu početnu bazu podataka
  }
  const initial = createInitialDatabase();
  saveDatabase(initial);
  return initial;
}

function saveDatabase(db: MockDatabase): void {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignoriši grešku kvote u pretraživaču
  }
}

function sanitizeUser(user: User & { password?: string }): User {
  return {
    id: user.id,
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
    avatar_color: user.avatar_color,
    avatar_url: user.avatar_url,
    cover_image: user.cover_image,
    created_at: user.created_at || '',
  };
}

function getMembersForTrip(db: MockDatabase, tripId: number): User[] {
  const memberIds = db.tripMembers
    .filter((tm) => tm.trip_id === tripId)
    .map((tm) => tm.user_id);

  return db.users
    .filter((u) => memberIds.includes(u.id))
    .map(sanitizeUser);
}

/**
 * Automatski izračunava podjelu neporavnatih troškova na sve članove putovanja
 * i minimizira broj transfera ("Ko kome duguje").
 */
function computeDebtsAndBalance(
  members: User[],
  expenses: TripExpense[],
  settlements: SettlementRecord[],
  currentUserId: number,
): { debts: DebtTransfer[]; userBalance: number } {
  if (members.length === 0) {
    return { debts: [], userBalance: 0 };
  }

  const unsettled = expenses.filter((e) => !e.is_settled);
  const totalUnsettled = unsettled.reduce((sum, e) => sum + e.amount, 0);
  const sharePerPerson = totalUnsettled / members.length;

  const balances = new Map<number, number>();
  for (const m of members) {
    balances.set(m.id, -sharePerPerson);
  }

  for (const exp of unsettled) {
    balances.set(exp.paid_by_user_id, (balances.get(exp.paid_by_user_id) ?? 0) + exp.amount);
  }

  for (const s of settlements) {
    if (balances.has(s.from_user_id) && balances.has(s.to_user_id)) {
      balances.set(s.from_user_id, (balances.get(s.from_user_id) ?? 0) + s.amount);
      balances.set(s.to_user_id, (balances.get(s.to_user_id) ?? 0) - s.amount);
    }
  }

  const userBalance = Number((balances.get(currentUserId) ?? 0).toFixed(2));

  const debtors: { user: User; amount: number }[] = [];
  const creditors: { user: User; amount: number }[] = [];

  for (const m of members) {
    const net = Number((balances.get(m.id) ?? 0).toFixed(2));
    if (net < -0.05) {
      debtors.push({ user: m, amount: Math.abs(net) });
    } else if (net > 0.05) {
      creditors.push({ user: m, amount: net });
    }
  }

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const debts: DebtTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const transferAmount = Math.min(debtors[i].amount, creditors[j].amount);
    if (transferAmount >= 0.05) {
      debts.push({
        id: `${debtors[i].user.id}->${creditors[j].user.id}`,
        fromUser: debtors[i].user,
        toUser: creditors[j].user,
        amount: Number(transferAmount.toFixed(2)),
      });
    }

    debtors[i].amount = Number((debtors[i].amount - transferAmount).toFixed(2));
    creditors[j].amount = Number((creditors[j].amount - transferAmount).toFixed(2));

    if (debtors[i].amount < 0.05) i++;
    if (creditors[j].amount < 0.05) j++;
  }

  return { debts, userBalance };
}

function generateInviteCode(title: string): string {
  const prefix =
    title
      .replace(/[^a-zA-Z]/g, '')
      .slice(0, 3)
      .toUpperCase() || 'TRP';
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${num}`;
}

export const tripMateApi = {
  // ---------------------------------------------------------------
  // AUTH CONTROLLER (POST /api/auth/login & /api/auth/register)
  // ---------------------------------------------------------------

  async getProfile(): Promise<User> {

    const token = localStorage.getItem(TOKEN_STORAGE_KEY);

    if (!token) {
      throw new Error('Morate se ponovo prijaviti.');
    }

    const response = await fetch(`${API_BASE_URL}/profile/me`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Dohvat profila nije uspio.');
    }

    localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify(data)
    );

    return data as User;
  },


  logout(): void {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  },

  // REST ruta: POST /api/auth/login
  async login(email: string, password: string): Promise<User> {
    return authRequest('/auth/login', {
      email,
      password,
    });
  },
  getSessionUser(): User | null {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);

    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  },

  // REST ruta: POST /api/auth/register
  async register(payload: {
    first_name: string;
    last_name: string;
    email: string;
    password: string;
  }): Promise<User> {
    return authRequest('/auth/register', payload);
  },

  // ---------------------------------------------------------------
  // PROFILE CONTROLLER (GET/PUT /api/users/me)
  // ---------------------------------------------------------------

  async updateProfile(
      userId: number,
      payload: {
        first_name: string;
        last_name: string;
        email: string;
        avatar_color?: string;
        avatar_url?: string;
        cover_image?: string;
      },
  ): Promise<User> {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);

    if (!token) {
      throw new Error('Morate se ponovo prijaviti.');
    }

    const response = await fetch(`${API_BASE_URL}/profile/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Spremanje profila nije uspjelo.');
    }

    const updatedUser = data.user as User;

    localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify(updatedUser)
    );

    return updatedUser;
  },



  async changePassword(
    userId: number,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    await new Promise((r) => setTimeout(r, 200));
    const db = loadDatabase();
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      throw new Error('Korisnički račun nije pronađen.');
    }
    if (user.password !== currentPassword) {
      throw new Error('Trenutna lozinka nije ispravna.');
    }
    if (newPassword.length < 6) {
      throw new Error('Nova lozinka mora imati najmanje 6 karaktera.');
    }
    user.password = newPassword;
    saveDatabase(db);
  },

  async getProfileStats(userId: number): Promise<ProfileStats> {
    const trips = await this.getMyTrips(userId);
    const db = loadDatabase();
    const tripIds = new Set(trips.map((t) => t.id));
    const uniqueDestinations = new Set(trips.map((t) => t.destination.trim().toLowerCase()));
    const totalPaidByUser = db.expenses
      .filter((e) => tripIds.has(e.trip_id) && e.paid_by_user_id === userId)
      .reduce((sum, e) => sum + e.amount, 0);
    const totalTripSpending = trips.reduce((sum, t) => sum + t.total_spent, 0);

    return {
      tripsCount: trips.length,
      destinationsCount: uniqueDestinations.size,
      totalPaidByUser,
      totalTripSpending,
      trips,
    };
  },

  // ---------------------------------------------------------------
  // TRIP CONTROLLER (GET, POST, PUT, DELETE /api/trips)
  // ---------------------------------------------------------------

  async getMyTrips(_userId: number): Promise<TripSummary[]> {
    const trips = await request<TripSummary[]>('/trips');
    const packing = loadDatabase().packing;
    return trips.map(trip => {
      const tasks = packing.filter(task => task.trip_id === trip.id);
      return { ...trip, packing_total: tasks.length,
        packing_ready: tasks.filter(task => task.status === 'Spremno').length };
    });
  },

  async getTripDashboard(tripId: number, currentUserId: number): Promise<TripDashboardData> {
    const trip = await request<Trip>(`/trips/${tripId}`);
    const db = loadDatabase();
    const expenses = db.expenses.filter(e => e.trip_id === tripId)
      .sort((a, b) => b.expense_date.localeCompare(a.expense_date));
    const itinerary = db.itinerary.filter(i => i.trip_id === tripId)
      .sort((a, b) => a.day_number - b.day_number || a.activity_time.localeCompare(b.activity_time));
    const packing = db.packing.filter(p => p.trip_id === tripId);
    const settlements = db.settlements.filter(s => s.trip_id === tripId);
    const { debts, userBalance } = computeDebtsAndBalance(trip.members, expenses, settlements, currentUserId);
    return { trip, expenses, itinerary, packing, debts, userBalance,
      totalSpent: expenses.reduce((sum, e) => sum + e.amount, 0) };
  },

  async createTrip(_userId: number, payload: TripInput): Promise<TripSummary> {
    return request('/trips', 'POST', payload);
  },
  async joinTripByCode(_userId: number, inviteCode: string): Promise<Trip> {
    return request('/trips/join', 'POST', { invite_code: inviteCode });
  },
  async updateTrip(tripId: number, payload: TripInput): Promise<void> {
    await request(`/trips/${tripId}`, 'PUT', payload);
  },
  async deleteTrip(tripId: number): Promise<void> {
    await request(`/trips/${tripId}`, 'DELETE');
  },

  async addExpense(
    tripId: number,
    payload: {
      title: string;
      amount: number;
      category: ExpenseCategory;
      expense_date: string;
      paid_by_user_id: number;
    },
  ): Promise<TripExpense> {
    const db = loadDatabase();
    const newExpense: TripExpense = {
      id: Date.now(),
      trip_id: tripId,
      title: payload.title.trim(),
      amount: Number(payload.amount),
      category: payload.category,
      expense_date: payload.expense_date,
      paid_by_user_id: Number(payload.paid_by_user_id),
      is_settled: false,
    };
    db.expenses.push(newExpense);
    saveDatabase(db);
    return newExpense;
  },

  async updateExpense(
    expenseId: number,
    payload: Partial<Omit<TripExpense, 'id' | 'trip_id'>>,
  ): Promise<void> {
    const db = loadDatabase();
    db.expenses = db.expenses.map((e) => (e.id === expenseId ? { ...e, ...payload } : e));
    saveDatabase(db);
  },

  async deleteExpense(expenseId: number): Promise<void> {
    const db = loadDatabase();
    db.expenses = db.expenses.filter((e) => e.id !== expenseId);
    saveDatabase(db);
  },

  async settleDebtTransfer(
    tripId: number,
    fromUserId: number,
    toUserId: number,
    amount: number,
    currentUserId: number,
  ): Promise<{ allSettled: boolean }> {
    const db = loadDatabase();
    db.settlements.push({
      id: Date.now(),
      trip_id: tripId,
      from_user_id: fromUserId,
      to_user_id: toUserId,
      amount,
    });

    const members = getMembersForTrip(db, tripId);
    const tripExpenses = db.expenses.filter((e) => e.trip_id === tripId);
    const tripSettlements = db.settlements.filter((s) => s.trip_id === tripId);
    const { debts } = computeDebtsAndBalance(members, tripExpenses, tripSettlements, currentUserId);

    const allSettled = debts.length === 0;
    if (allSettled) {
      db.expenses = db.expenses.map((e) =>
        e.trip_id === tripId ? { ...e, is_settled: true } : e,
      );
      db.settlements = db.settlements.filter((s) => s.trip_id !== tripId);
    }
    saveDatabase(db);
    return { allSettled };
  },

  // ---------------------------------------------------------------
  // ITINERARY CONTROLLER (GET, POST, PUT, DELETE /api/itinerary)
  // ---------------------------------------------------------------
  async addItineraryItem(
    tripId: number,
    payload: {
      day_number: number;
      activity_time: string;
      title: string;
      location: string;
      estimated_cost: number;
      status: ItineraryStatus;
    },
  ): Promise<ItineraryItem> {
    const db = loadDatabase();
    const item: ItineraryItem = {
      id: Date.now(),
      trip_id: tripId,
      day_number: Number(payload.day_number) || 1,
      activity_time: payload.activity_time || '10:00',
      title: payload.title.trim(),
      location: payload.location.trim(),
      estimated_cost: Number(payload.estimated_cost) || 0,
      status: payload.status,
    };
    db.itinerary.push(item);
    saveDatabase(db);
    return item;
  },

  async updateItineraryItem(
    itemId: number,
    payload: Partial<Omit<ItineraryItem, 'id' | 'trip_id'>>,
  ): Promise<void> {
    const db = loadDatabase();
    db.itinerary = db.itinerary.map((item) =>
      item.id === itemId ? { ...item, ...payload } : item,
    );
    saveDatabase(db);
  },

  async deleteItineraryItem(itemId: number): Promise<void> {
    const db = loadDatabase();
    db.itinerary = db.itinerary.filter((item) => item.id !== itemId);
    saveDatabase(db);
  },

  // ---------------------------------------------------------------
  // PACKING CONTROLLER (GET, POST, PUT, DELETE /api/packing)
  // ---------------------------------------------------------------
  async addPackingTask(
    tripId: number,
    payload: {
      title: string;
      item_type: PackingItemType;
      assigned_user_id: number | null;
    },
  ): Promise<PackingTask> {
    const db = loadDatabase();
    const task: PackingTask = {
      id: Date.now(),
      trip_id: tripId,
      title: payload.title.trim(),
      item_type: payload.item_type,
      assigned_user_id: payload.assigned_user_id,
      status: 'Čeka',
    };
    db.packing.unshift(task);
    saveDatabase(db);
    return task;
  },

  async updatePackingTask(
    taskId: number,
    payload: Partial<Omit<PackingTask, 'id' | 'trip_id'>> & { status?: PackingStatus },
  ): Promise<void> {
    const db = loadDatabase();
    db.packing = db.packing.map((task) =>
      task.id === taskId ? { ...task, ...payload } : task,
    );
    saveDatabase(db);
  },

  async deletePackingTask(taskId: number): Promise<void> {
    const db = loadDatabase();
    db.packing = db.packing.filter((task) => task.id !== taskId);
    saveDatabase(db);
  },
};
