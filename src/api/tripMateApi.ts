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

/**
 * TripMate API servisni sloj (localStorage priprema dok se ne poveže pravi backend)
 * ------------------------------------------------------------------
 * Sve metode koriste tačne nazive polja iz modela u dokumentaciji i
 * prate REST rute Express.js backenda:
 *   - Auth:      POST /api/auth/login, POST /api/auth/register
 *   - Profile:   GET /api/users/me, PUT /api/users/me
 *   - Trips:     GET /api/trips, GET /api/trips/:id, POST /api/trips,
 *                POST /api/trips/join, PUT /api/trips/:id, DELETE /api/trips/:id
 *   - Expenses:  GET/POST /api/trips/:tripId/expenses, PUT/DELETE /api/expenses/:id
 *   - Itinerary: GET/POST /api/trips/:tripId/itinerary, PUT/DELETE /api/itinerary/:id
 *   - Packing:   GET/POST /api/trips/:tripId/packing, PUT/DELETE /api/packing/:id
 */

const DB_STORAGE_KEY = 'tripmate_db_v1';
const SESSION_STORAGE_KEY = 'tripmate_auth_user_v1';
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
  getSessionUser(): User | null {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as User;
      const db = loadDatabase();
      const fresh = db.users.find((u) => u.id === parsed.id);
      if (!fresh) {
        this.logout();
        return null;
      }
      return sanitizeUser(fresh);
    } catch {
      return null;
    }
  },

  logout(): void {
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      const db = loadDatabase();
      const hasDemoUser = db.users.some((u) => u.id === -1);
      const hasDemoTrips = db.tripMembers.some((tm) => tm.user_id === -1);
      if (hasDemoUser && !hasDemoTrips) {
        db.users = db.users.filter((u) => u.id !== -1);
        saveDatabase(db);
      }
    } catch {
      // Ignoriši grešku
    }
  },

  // REST ruta: POST /api/auth/login
  async login(email: string, password: string): Promise<User> {
    await new Promise((r) => setTimeout(r, 280));
    const normalizedEmail = email.trim().toLowerCase();
    const db = loadDatabase();
    let found = db.users.find(
      (u) => u.email.toLowerCase() === normalizedEmail && u.password === password,
    );

    if (!found && normalizedEmail === 'amel@tripmate.ba' && password === 'password123') {
      found = db.users.find((u) => u.id === -1);
      if (!found) {
        found = {
          id: -1,
          first_name: 'Demo',
          last_name: 'Putnik',
          email: 'demo@tripmate.app',
          password: 'password123',
          avatar_color: '#0FA3A3',
          cover_image: '',
          created_at: '',
        };
        db.users.push(found);
        saveDatabase(db);
      }
    }

    if (!found) {
      throw new Error('Pogrešan email ili lozinka.');
    }
    const clean = sanitizeUser(found);
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(clean));
    return clean;
  },

  // REST ruta: POST /api/auth/register
  async register(payload: {
    first_name: string;
    last_name: string;
    email: string;
    password: string;
  }): Promise<User> {
    await new Promise((r) => setTimeout(r, 320));
    const db = loadDatabase();
    const normalizedEmail = payload.email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new Error('Korisnik s ovom email adresom već postoji.');
    }
    if (payload.password.length < 6) {
      throw new Error('Lozinka mora imati najmanje 6 karaktera.');
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    const newUser: User & { password: string } = {
      id: Date.now(),
      first_name: payload.first_name.trim(),
      last_name: payload.last_name.trim(),
      email: normalizedEmail,
      password: payload.password,
      avatar_color: AVATAR_COLORS[db.users.length % AVATAR_COLORS.length],
      created_at: todayIso,
    };
    db.users.push(newUser);
    saveDatabase(db);
    const clean = sanitizeUser(newUser);
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(clean));
    return clean;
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
    const db = loadDatabase();
    const normalizedEmail = payload.email.trim().toLowerCase();
    const emailTaken = db.users.some(
      (u) => u.id !== userId && u.email.toLowerCase() === normalizedEmail,
    );
    if (emailTaken) {
      throw new Error('Ovaj email već koristi drugi korisnik.');
    }

    let updatedUser: (User & { password: string }) | undefined;
    db.users = db.users.map((u) => {
      if (u.id !== userId) return u;
      updatedUser = {
        ...u,
        first_name: payload.first_name.trim(),
        last_name: payload.last_name.trim(),
        email: normalizedEmail,
        avatar_color: payload.avatar_color ?? u.avatar_color,
        avatar_url: payload.avatar_url !== undefined ? payload.avatar_url : u.avatar_url,
        cover_image: payload.cover_image !== undefined ? payload.cover_image : u.cover_image,
      };
      return updatedUser;
    });

    if (!updatedUser) {
      throw new Error('Korisnički profil nije pronađen.');
    }

    saveDatabase(db);
    const clean = sanitizeUser(updatedUser);
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(clean));
    return clean;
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
  async getMyTrips(userId: number): Promise<TripSummary[]> {
    const db = loadDatabase();
    const memberTripIds = db.tripMembers
      .filter((tm) => tm.user_id === userId)
      .map((tm) => tm.trip_id);

    return db.trips
      .filter((t) => memberTripIds.includes(t.id))
      .map((trip) => {
        const members = getMembersForTrip(db, trip.id);
        const tripExpenses = db.expenses.filter((e) => e.trip_id === trip.id);
        const tripPacking = db.packing.filter((p) => p.trip_id === trip.id);
        return {
          ...trip,
          members,
          total_spent: tripExpenses.reduce((sum, e) => sum + e.amount, 0),
          packing_ready: tripPacking.filter((p) => p.status === 'Spremno').length,
          packing_total: tripPacking.length,
        };
      });
  },

  async getTripDashboard(tripId: number, currentUserId: number): Promise<TripDashboardData> {
    const db = loadDatabase();
    const rawTrip = db.trips.find((t) => t.id === tripId);
    if (!rawTrip) {
      throw new Error('Putovanje nije pronađeno.');
    }

    const members = getMembersForTrip(db, tripId);
    const expenses = db.expenses
      .filter((e) => e.trip_id === tripId)
      .sort((a, b) => b.expense_date.localeCompare(a.expense_date));
    const itinerary = db.itinerary
      .filter((i) => i.trip_id === tripId)
      .sort((a, b) => a.day_number - b.day_number || a.activity_time.localeCompare(b.activity_time));
    const packing = db.packing.filter((p) => p.trip_id === tripId);
    const settlements = db.settlements.filter((s) => s.trip_id === tripId);

    const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
    const { debts, userBalance } = computeDebtsAndBalance(
      members,
      expenses,
      settlements,
      currentUserId,
    );

    return {
      trip: { ...rawTrip, members },
      expenses,
      itinerary,
      packing,
      debts,
      userBalance,
      totalSpent,
    };
  },

  async createTrip(
    userId: number,
    payload: {
      title: string;
      destination: string;
      start_date: string;
      end_date: string;
      planned_budget: number;
      cover_image?: string;
      cover_author?: string;
      cover_license?: string;
      cover_source_url?: string;
    },
  ): Promise<TripSummary> {
    const db = loadDatabase();
    const id = Date.now();
    const newTrip: Omit<Trip, 'members'> = {
      id,
      title: payload.title.trim(),
      destination: payload.destination.trim(),
      start_date: payload.start_date,
      end_date: payload.end_date,
      planned_budget: Number(payload.planned_budget) || 0,
      invite_code: generateInviteCode(payload.title),
      created_by: userId,
      cover_image: payload.cover_image || '',
      cover_author: payload.cover_author || '',
      cover_license: payload.cover_license || '',
      cover_source_url: payload.cover_source_url || '',
    };
    db.trips.unshift(newTrip);
    db.tripMembers.push({ trip_id: id, user_id: userId });
    saveDatabase(db);
    return {
      ...newTrip,
      members: getMembersForTrip(db, id),
      total_spent: 0,
      packing_ready: 0,
      packing_total: 0,
    };
  },

  async joinTripByCode(userId: number, inviteCode: string): Promise<Trip> {
    const db = loadDatabase();
    const normalized = inviteCode.trim().toUpperCase();
    const foundTrip = db.trips.find((t) => t.invite_code.toUpperCase() === normalized);
    if (!foundTrip) {
      throw new Error('Pozivni kod nije validan. Provjerite kod i pokušajte ponovo.');
    }
    const alreadyMember = db.tripMembers.some(
      (tm) => tm.trip_id === foundTrip.id && tm.user_id === userId,
    );
    if (alreadyMember) {
      throw new Error(`Već ste član putovanja "${foundTrip.title}".`);
    }
    db.tripMembers.push({ trip_id: foundTrip.id, user_id: userId });
    saveDatabase(db);
    return {
      ...foundTrip,
      members: getMembersForTrip(db, foundTrip.id),
    };
  },

  async updateTrip(
    tripId: number,
    payload: {
      title: string;
      destination: string;
      start_date: string;
      end_date: string;
      planned_budget: number;
      cover_image?: string;
      cover_author?: string;
      cover_license?: string;
      cover_source_url?: string;
    },
  ): Promise<void> {
    const db = loadDatabase();
    db.trips = db.trips.map((t) =>
      t.id === tripId
        ? {
            ...t,
            title: payload.title.trim(),
            destination: payload.destination.trim(),
            start_date: payload.start_date,
            end_date: payload.end_date,
            planned_budget: Number(payload.planned_budget) || 0,
            cover_image: payload.cover_image !== undefined ? payload.cover_image : t.cover_image,
            cover_author: payload.cover_author !== undefined ? payload.cover_author : t.cover_author,
            cover_license:
              payload.cover_license !== undefined ? payload.cover_license : t.cover_license,
            cover_source_url:
              payload.cover_source_url !== undefined
                ? payload.cover_source_url
                : t.cover_source_url,
          }
        : t,
    );
    saveDatabase(db);
  },

  async deleteTrip(tripId: number): Promise<void> {
    const db = loadDatabase();
    db.trips = db.trips.filter((t) => t.id !== tripId);
    db.tripMembers = db.tripMembers.filter((tm) => tm.trip_id !== tripId);
    db.expenses = db.expenses.filter((e) => e.trip_id !== tripId);
    db.itinerary = db.itinerary.filter((i) => i.trip_id !== tripId);
    db.packing = db.packing.filter((p) => p.trip_id !== tripId);
    db.settlements = db.settlements.filter((s) => s.trip_id !== tripId);
    saveDatabase(db);
  },

  // ---------------------------------------------------------------
  // EXPENSE CONTROLLER (GET, POST, PUT, DELETE /api/expenses)
  // ---------------------------------------------------------------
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
