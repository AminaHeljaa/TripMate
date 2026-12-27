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

const DB_STORAGE_KEY = 'tripmate_db_v1';
const LEGACY_DEMO_KEYS = ['tripmate_demo_db_v2', 'tripmate_auth_user_v2'];
interface MockDatabase {
  users: (User & { password: string })[];
  trips: Omit<Trip, 'members'>[];
  tripMembers: { trip_id: number; user_id: number }[];
  itinerary: ItineraryItem[];
  packing: PackingTask[];
}

function createInitialDatabase(): MockDatabase {
  return {
    users: [],
    trips: [],
    tripMembers: [],
    itinerary: [],
    packing: [],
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
          itinerary: Array.isArray(parsed.itinerary) ? parsed.itinerary : [],
          packing: Array.isArray(parsed.packing) ? parsed.packing : [],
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
    const uniqueDestinations = new Set(trips.map((t) => t.destination.trim().toLowerCase()));
    const expenseResults = await Promise.all(trips.map((trip) => this.getExpenses(trip.id)));
    const totalPaidByUser = expenseResults.flatMap(result => result.expenses)
      .filter(expense => expense.paid_by_user_id === userId)
      .reduce((sum, expense) => sum + expense.amount, 0);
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
    const [trip, expenseData] = await Promise.all([
      request<Trip>(`/trips/${tripId}`),
      this.getExpenses(tripId),
    ]);
    const db = loadDatabase();
    const expenses = expenseData.expenses;
    const debts = expenseData.debts;
    const itinerary = db.itinerary.filter(i => i.trip_id === tripId)
      .sort((a, b) => a.day_number - b.day_number || a.activity_time.localeCompare(b.activity_time));
    const packing = db.packing.filter(p => p.trip_id === tripId);
    const userBalance = Number(debts.reduce((balance, debt) => {
      if (debt.toUser.id === currentUserId) return balance + debt.amount;
      if (debt.fromUser.id === currentUserId) return balance - debt.amount;
      return balance;
    }, 0).toFixed(2));
    return { trip, expenses, itinerary, packing, debts, userBalance, settlementsPending: expenseData.settlementsPending,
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

  // Opcionalni serverski filter. Dugovanja se uvijek računaju iz svih kategorija.
  async getExpenses(tripId: number, category?: ExpenseCategory): Promise<{
    expenses: TripExpense[]; debts: DebtTransfer[]; settlementsPending: boolean;
  }> {
    return request(`/trips/${tripId}/expenses${category ? `?category=${encodeURIComponent(category)}` : ''}`);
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
    return request<TripExpense>(`/trips/${tripId}/expenses`, 'POST', payload);
  },

  async updateExpense(
    expenseId: number,
    payload: Partial<Omit<TripExpense, 'id' | 'trip_id'>>,
  ): Promise<void> {
    await request(`/expenses/${expenseId}`, 'PUT', payload);
  },

  async deleteExpense(expenseId: number): Promise<void> {
    await request(`/expenses/${expenseId}`, 'DELETE');
  },

  async settleDebtTransfer(
    tripId: number,
    fromUserId: number,
    toUserId: number,
    amount: number,
    _currentUserId: number,
  ): Promise<{ allSettled: boolean }> {
    return request<{ allSettled: boolean }>(`/trips/${tripId}/settlements`, 'PUT', {
      from_user_id: fromUserId,
      to_user_id: toUserId,
      amount,
    });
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
