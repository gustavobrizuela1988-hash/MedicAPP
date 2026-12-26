const STORAGE_PREFIX = "medicapp_local_db_v1:";
const AUTH_KEY = "medicapp_local_auth_v1";
const SEED_KEY = "medicapp_local_seeded_v2";

const isBrowser = typeof window !== "undefined" && typeof window.localStorage !== "undefined";
const memoryStore = new Map();

const MIGRATED_KEY = "medicapp_cloud_migrated_v1";
let cloudProbePromise = null;
let migrationPromise = null;

async function migrateLocalToCloudOnce() {
  if (!isBrowser) return;
  try {
    if (window.localStorage.getItem(MIGRATED_KEY)) return;
    window.localStorage.setItem(MIGRATED_KEY, "1");
    const keys = Object.keys(window.localStorage).filter((k) => k.startsWith(STORAGE_PREFIX));
    for (const key of keys) {
      const entity = key.slice(STORAGE_PREFIX.length);
      const raw = window.localStorage.getItem(key);
      const rows = raw ? JSON.parse(raw) : [];
      if (Array.isArray(rows) && rows.length > 0) {
        await callCloud({ action: "bulkCreate", entity, items: rows });
      }
    }
  } catch {
    // Ignore migration errors
  }
}

async function isCloudEnabled() {
  if (!isBrowser) return false;
  if (!cloudProbePromise) {
    cloudProbePromise = fetch("/api/db", { method: "GET" })
      .then((r) => r.json())
      .then((d) => Boolean(d?.configured))
      .catch(() => false);
  }
  const enabled = await cloudProbePromise;
  if (enabled && !migrationPromise) {
    migrationPromise = migrateLocalToCloudOnce();
  }
  return enabled;
}

async function callCloud(payload) {
  const res = await fetch("/api/db", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw Object.assign(new Error(data?.error || "Error de servidor"), { status: res.status });
  }
  return data;
}

function readStore(entityName) {
  const key = `${STORAGE_PREFIX}${entityName}`;
  try {
    if (isBrowser) {
      const raw = window.localStorage.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
    return memoryStore.get(key) ?? [];
  } catch {
    return [];
  }
}

function writeStore(entityName, rows) {
  const key = `${STORAGE_PREFIX}${entityName}`;
  const normalized = Array.isArray(rows) ? rows : [];
  try {
    if (isBrowser) {
      window.localStorage.setItem(key, JSON.stringify(normalized));
    } else {
      memoryStore.set(key, normalized);
    }
  } catch {
    memoryStore.set(key, normalized);
  }
}

function ensureSeedData() {
  if (!isBrowser) return;
  try {
    if (window.localStorage.getItem(SEED_KEY)) return;
    window.localStorage.setItem(SEED_KEY, "1");

    if (readStore("Centro").length === 0) {
      writeStore("Centro", [
        {
          id: "centro-demo-1",
          nombre: "Clínica Demo Salud Integral",
          tipo: "Clínica",
          modulo: "clinica",
          estado: "Activo",
          especialidades: ["Medicina General", "Pediatría", "Cardiología"],
          todas_especialidades: false,
          rif: "J-40123456-7",
          ciudad: "Caracas",
          direccion: "Av. Principal de Las Mercedes, Edif. Salud Piso 3",
          telefono: "0414-5550199",
          correo: "contacto@clinicademo.com",
          contacto_nombre: "Dra. Valeria Mendoza",
          admin_email: "clinica@demo.com",
          fecha_alta: new Date().toISOString().slice(0, 10),
          mensualidad: 59,
          demo_codigo: "clinica-demo",
          demo_activo: true,
          created_date: new Date().toISOString(),
        },
      ]);
    }

    const existingUsers = readStore("User");
    if (existingUsers.length === 0 || !existingUsers.some((u) => u.email === "clinica@demo.com")) {
      const baseUsers = existingUsers.length
        ? existingUsers.map((u) => (u.email === "admin@medicapp.local" && !u.password ? { ...u, password: "admin123" } : u))
        : [
            {
              id: "local-admin",
              email: "admin@medicapp.local",
              password: "admin123",
              full_name: "Propietario MedicApp",
              role: "admin",
              cargo: "Administrador",
              centro_id: "",
              created_date: new Date().toISOString(),
            },
          ];
      if (!baseUsers.some((u) => u.email === "clinica@demo.com")) {
        baseUsers.push(
          {
            id: "demo-clinica-admin",
            email: "clinica@demo.com",
            password: "demo123",
            full_name: "Dra. Valeria Mendoza",
            role: "user",
            cargo: "Administrador",
            centro_id: "centro-demo-1",
            created_date: new Date().toISOString(),
          },
          {
            id: "demo-clinica-doc",
            email: "doctor@demo.com",
            password: "demo123",
            full_name: "Dr. Carlos Rivas",
            role: "user",
            cargo: "Médico",
            mpps: "MPPS 90421",
            centro_id: "centro-demo-1",
            created_date: new Date().toISOString(),
          },
          {
            id: "demo-clinica-rec",
            email: "recepcion@demo.com",
            password: "demo123",
            full_name: "Laura Gómez",
            role: "user",
            cargo: "Recepción",
            centro_id: "centro-demo-1",
            created_date: new Date().toISOString(),
          }
        );
      }
      writeStore("User", baseUsers);
    }

    if (readStore("Medico").length === 0) {
      writeStore("Medico", [
        {
          id: "med-demo-1",
          centro_id: "centro-demo-1",
          nombre_completo: "Dr. Carlos Rivas",
          especialidad_principal: "Medicina General",
          colegiatura_mpps: "MPPS 90421",
          activo: true,
          created_date: new Date().toISOString(),
        },
      ]);
    }

    if (readStore("Paciente").length === 0) {
      writeStore("Paciente", [
        {
          id: "pac-demo-1",
          centro_id: "centro-demo-1",
          codigo: "PAC-001",
          nombre_completo: "María Fernanda Rojas",
          cedula: "V-18456321",
          fecha_nacimiento: "1988-04-12",
          sexo: "Femenino",
          telefono: "0414-1234567",
          correo: "maria.rojas@ejemplo.com",
          alergias_criticas: "Penicilina",
          activo: true,
          created_date: new Date().toISOString(),
        },
      ]);
    }

    if (readStore("Cie10").length === 0) {
      const cie10Seed = [
        ["J00", "Rinofaringitis aguda (resfriado común)"],
        ["J06.9", "Infección aguda de las vías respiratorias superiores"],
        ["I10", "Hipertensión esencial (primaria)"],
        ["E11.9", "Diabetes mellitus tipo 2, sin complicaciones"],
        ["K29.7", "Gastritis, no especificada"],
        ["M54.5", "Lumbago no especificado"],
        ["N39.0", "Infección de vías urinarias, sitio no especificado"],
        ["R51", "Cefalea"],
        ["A09", "Diarrea y gastroenteritis de presunto origen infeccioso"],
        ["L20.9", "Dermatitis atópica, no especificada"],
        ["Z00.0", "Examen médico general"],
        ["Z34.9", "Supervisión de embarazo normal, no especificado"],
      ].map(([codigo, descripcion], i) => ({
        id: `cie10_${i + 1}`,
        codigo,
        descripcion,
        created_date: new Date().toISOString(),
      }));
      writeStore("Cie10", cie10Seed);
    }

    if (readStore("Especialidad").length === 0) {
      const espSeed = [
        "Medicina General",
        "Pediatría",
        "Ginecología",
        "Cardiología",
        "Dermatología",
        "Odontología",
      ].map((nombre, i) => ({
        id: `esp_${i + 1}`,
        centro_id: "centro-demo-1",
        nombre,
        activa: true,
        orden: i + 1,
        created_date: new Date().toISOString(),
      }));
      writeStore("Especialidad", espSeed);
    }
  } catch {
    // Ignore storage errors
  }
}

function makeId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `loc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function matchCondition(actual, expected) {
  if (expected && typeof expected === "object" && !Array.isArray(expected)) {
    return Object.entries(expected).every(([op, target]) => {
      if (op === "$ne") return (actual ?? "") !== target;
      if (op === "$eq") return actual === target;
      if (op === "$gte") return actual != null && String(actual) >= String(target);
      if (op === "$lte") return actual != null && String(actual) <= String(target);
      if (op === "$gt") return actual != null && String(actual) > String(target);
      if (op === "$lt") return actual != null && String(actual) < String(target);
      if (op === "$in") return Array.isArray(target) && target.includes(actual);
      if (op === "$nin") return Array.isArray(target) && !target.includes(actual);
      if (op === "$regex") return new RegExp(target, "i").test(String(actual ?? ""));
      return actual === expected;
    });
  }
  return actual === expected;
}

function matchesQuery(row, query = {}) {
  if (!query || typeof query !== "object") return true;
  return Object.entries(query).every(([field, expected]) => {
    if (expected === undefined) return true;
    return matchCondition(row?.[field], expected);
  });
}

function normalizeOptions(sortOrOptions, limitMaybe) {
  if (sortOrOptions && typeof sortOrOptions === "object" && !Array.isArray(sortOrOptions)) {
    return {
      sort: sortOrOptions.sort || null,
      limit: typeof sortOrOptions.limit === "number" ? sortOrOptions.limit : undefined,
    };
  }
  return {
    sort: typeof sortOrOptions === "string" ? sortOrOptions : null,
    limit: typeof limitMaybe === "number" ? limitMaybe : undefined,
  };
}

function sortRows(rows, sortField) {
  if (!sortField) return rows;
  const desc = sortField.startsWith("-");
  const key = desc ? sortField.slice(1) : sortField;
  return [...rows].sort((a, b) => {
    const av = a?.[key] ?? "";
    const bv = b?.[key] ?? "";
    if (av === bv) return 0;
    const cmp = String(av).localeCompare(String(bv), undefined, { numeric: true });
    return desc ? -cmp : cmp;
  });
}

function createEntityApi(entityName) {
  return {
    async list(sortOrOptions, limitMaybe) {
      const { sort, limit } = normalizeOptions(sortOrOptions, limitMaybe);
      if (await isCloudEnabled()) {
        return callCloud({ action: "list", entity: entityName, sort, limit });
      }
      ensureSeedData();
      const sorted = sortRows(readStore(entityName), sort);
      const items = typeof limit === "number" ? sorted.slice(0, limit) : sorted;
      return { items, total: sorted.length };
    },

    async filter(query = {}, sortOrOptions, limitMaybe) {
      const { sort, limit } = normalizeOptions(sortOrOptions, limitMaybe);
      if (await isCloudEnabled()) {
        return callCloud({ action: "filter", entity: entityName, query, sort, limit });
      }
      ensureSeedData();
      const filtered = readStore(entityName).filter((r) => matchesQuery(r, query));
      const sorted = sortRows(filtered, sort);
      const items = typeof limit === "number" ? sorted.slice(0, limit) : sorted;
      return { items, total: sorted.length };
    },

    async get(id) {
      if (await isCloudEnabled()) {
        const res = await callCloud({ action: "get", entity: entityName, id });
        return res.item ?? null;
      }
      ensureSeedData();
      return readStore(entityName).find((r) => r.id === id) ?? null;
    },

    async count(query) {
      if (await isCloudEnabled()) {
        const res = await callCloud({ action: "count", entity: entityName, query });
        return res.count ?? 0;
      }
      ensureSeedData();
      const rows = readStore(entityName);
      return query ? rows.filter((r) => matchesQuery(r, query)).length : rows.length;
    },

    async aggregate({ query = {}, groupBy, sum = [] } = {}) {
      if (await isCloudEnabled()) {
        return callCloud({ action: "aggregate", entity: entityName, query, groupBy, sum });
      }
      ensureSeedData();
      const rows = readStore(entityName).filter((r) => matchesQuery(r, query));
      if (!groupBy) {
        const result = { count: rows.length };
        for (const field of sum) {
          result[`sum_${field}`] = rows.reduce((acc, r) => acc + (Number(r?.[field]) || 0), 0);
        }
        return { rows: [result] };
      }
      const groups = new Map();
      for (const row of rows) {
        const key = row?.[groupBy] ?? "";
        if (!groups.has(key)) {
          const entry = { [groupBy]: key, count: 0 };
          for (const field of sum) entry[`sum_${field}`] = 0;
          groups.set(key, entry);
        }
        const entry = groups.get(key);
        entry.count += 1;
        for (const field of sum) {
          entry[`sum_${field}`] += Number(row?.[field]) || 0;
        }
      }
      return { rows: Array.from(groups.values()) };
    },

    async create(data = {}) {
      if (await isCloudEnabled()) {
        const res = await callCloud({ action: "create", entity: entityName, data });
        return res.item;
      }
      ensureSeedData();
      const now = new Date().toISOString();
      const record = {
        id: data.id || makeId(),
        created_date: data.created_date || now,
        updated_date: now,
        ...data,
      };
      const rows = readStore(entityName);
      rows.push(record);
      writeStore(entityName, rows);
      return record;
    },

    async bulkCreate(items = []) {
      if (await isCloudEnabled()) {
        const res = await callCloud({ action: "bulkCreate", entity: entityName, items });
        return res.items || [];
      }
      const created = [];
      for (const item of items) {
        created.push(await this.create(item));
      }
      return created;
    },

    async update(id, patch = {}) {
      if (await isCloudEnabled()) {
        const res = await callCloud({ action: "update", entity: entityName, id, patch });
        return res.item ?? null;
      }
      ensureSeedData();
      const rows = readStore(entityName);
      let updated = null;
      const next = rows.map((row) => {
        if (row.id !== id) return row;
        updated = { ...row, ...patch, updated_date: new Date().toISOString() };
        return updated;
      });
      writeStore(entityName, next);
      return updated;
    },

    async bulkUpdate(updates = []) {
      const results = [];
      for (const item of updates) {
        if (item?.id) results.push(await this.update(item.id, item.data ?? item));
      }
      return results;
    },

    async updateMany(query = {}, patch = {}) {
      if (await isCloudEnabled()) {
        return callCloud({ action: "updateMany", entity: entityName, query, patch });
      }
      ensureSeedData();
      const rows = readStore(entityName);
      let count = 0;
      const next = rows.map((row) => {
        if (!matchesQuery(row, query)) return row;
        count += 1;
        return { ...row, ...patch, updated_date: new Date().toISOString() };
      });
      writeStore(entityName, next);
      return { count };
    },

    async upsert(record = {}) {
      if (record.id && (await this.get(record.id))) {
        return this.update(record.id, record);
      }
      return this.create(record);
    },

    async delete(id) {
      if (await isCloudEnabled()) {
        return callCloud({ action: "delete", entity: entityName, id });
      }
      ensureSeedData();
      const rows = readStore(entityName);
      const next = rows.filter((r) => r.id !== id);
      writeStore(entityName, next);
      return { deleted: rows.length !== next.length, id };
    },

    async deleteMany(query = {}) {
      if (await isCloudEnabled()) {
        return callCloud({ action: "deleteMany", entity: entityName, query });
      }
      ensureSeedData();
      const rows = readStore(entityName);
      const remaining = rows.filter((r) => !matchesQuery(r, query));
      writeStore(entityName, remaining);
      return { deletedCount: rows.length - remaining.length };
    },

    async importEntities(rows = []) {
      return this.bulkCreate(rows);
    },
  };
}

const entityCache = new Map();

const entities = new Proxy(
  {},
  {
    get(_target, prop) {
      if (typeof prop !== "string") return undefined;
      if (!entityCache.has(prop)) {
        entityCache.set(prop, createEntityApi(prop));
      }
      return entityCache.get(prop);
    },
  }
);

const DEFAULT_ADMIN = {
  id: "local-admin",
  email: "admin@medicapp.local",
  full_name: "Propietario MedicApp",
  role: "admin",
  cargo: "Administrador",
  centro_id: "",
};

function readSessionUser() {
  try {
    if (!isBrowser) return null;
    const raw = window.localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeSessionUser(user) {
  try {
    if (!isBrowser) return;
    if (!user) window.localStorage.removeItem(AUTH_KEY);
    else window.localStorage.setItem(AUTH_KEY, JSON.stringify(user));
  } catch {
    // Ignorar errores de almacenamiento privado
  }
}

const auth = {
  hasToken() {
    if (!isBrowser) return false;
    return Boolean(readSessionUser());
  },
  setToken(token) {
    if (!isBrowser || !token) return;
    if (!readSessionUser()) {
      writeSessionUser(DEFAULT_ADMIN);
    }
  },
  async me() {
    const session = readSessionUser();
    if (!session) {
      throw Object.assign(new Error("Unauthorized"), { status: 401 });
    }
    if (await isCloudEnabled()) {
      const fresh = await entities.User.get(session.id);
      if (fresh) {
        writeSessionUser(fresh);
        return fresh;
      }
      return session;
    }
    ensureSeedData();
    const users = readStore("User");
    const fresh = users.find((u) => u.id === session.id || u.email === session.email);
    return fresh || session;
  },
  async isAuthenticated() {
    return this.hasToken();
  },
  async login(credentials = {}) {
    const identifier = String(credentials.email || credentials.username || "").trim().toLowerCase();
    const password = String(credentials.password || "");
    if (!identifier) throw new Error("Ingrese su correo o usuario.");
    if (await isCloudEnabled()) {
      const res = await callCloud({ action: "login", identifier, password });
      writeSessionUser(res.user);
      return res;
    }
    ensureSeedData();
    const users = readStore("User");
    const user = users.find(
      (u) =>
        String(u.email || "").toLowerCase() === identifier ||
        String(u.username || "").toLowerCase() === identifier
    );
    if (!user) {
      throw new Error("Usuario no registrado. Verifica el correo/usuario o crea una cuenta.");
    }
    if (user.password && password && user.password !== password) {
      throw new Error("Contraseña incorrecta.");
    }
    if (user.password && !password && !credentials.quick) {
      throw new Error("Ingrese su contraseña.");
    }
    writeSessionUser(user);
    return { user, access_token: `local_${user.id}` };
  },
  async loginViaEmailPassword(email, password) {
    return this.login({ email, password });
  },
  async register({ email, password, full_name } = {}) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail) throw new Error("El correo es obligatorio.");
    if (await isCloudEnabled()) {
      const res = await callCloud({ action: "register", identifier: cleanEmail, password, full_name });
      writeSessionUser(res.user);
      return res;
    }
    ensureSeedData();
    const users = readStore("User");
    let user = users.find((u) => String(u.email || "").toLowerCase() === cleanEmail);
    if (!user) {
      user = await entities.User.create({
        email: cleanEmail,
        full_name: full_name || cleanEmail.split("@")[0],
        role: users.length === 0 ? "admin" : "user",
        cargo: "Administrador",
        centro_id: "",
        password: password || "demo123",
      });
    }
    writeSessionUser(user);
    return { user, access_token: `local_${user.id}` };
  },
  async verifyOtp({ email } = {}) {
    return this.login({ email });
  },
  async resendOtp() {
    return { ok: true };
  },
  async resetPasswordRequest() {
    return { ok: true };
  },
  async resetPassword() {
    return { ok: true };
  },
  async logout(redirectUrl) {
    writeSessionUser(null);
    if (isBrowser && redirectUrl) {
      window.location.href = "/login";
    }
  },
  redirectToLogin(returnTo = "/") {
    if (!isBrowser) return;
    const url = new URL("/login", window.location.origin);
    if (returnTo) url.searchParams.set("returnTo", returnTo);
    window.location.href = url.href;
  },
  async loginWithProvider(_provider, returnTo = "/") {
    await this.login({ email: "admin@medicapp.local", full_name: "Propietario MedicApp", quick: true });
    if (isBrowser) {
      window.location.href = returnTo || "/";
    }
  },
  async updateMe(patch = {}) {
    const current = await this.me();
    const next = await entities.User.update(current.id, patch);
    const merged = next || { ...current, ...patch };
    writeSessionUser(merged);
    return merged;
  },
};

const functions = {
  async invoke() {
    return { data: null };
  },
};

const integrations = {
  Core: {
    async InvokeLLM() {
      return { output: "" };
    },
    async SendEmail() {
      return { ok: true };
    },
    async UploadFile({ file } = {}) {
      if (!file) return { file_url: "" };
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve({ file_url: String(reader.result || "") });
        reader.onerror = () => reject(new Error("No se pudo leer el archivo."));
        reader.readAsDataURL(file);
      });
    },
  },
};

export const base44 = {
  entities,
  auth,
  functions,
  integrations,
};
