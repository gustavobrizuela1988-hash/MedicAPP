import { Pool } from "pg";
import { randomUUID } from "node:crypto";

function getDbUrl() {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    ""
  );
}

let pool = null;
let initialized = false;

function getPool() {
  const dbUrl = getDbUrl();
  if (!dbUrl) return null;
  if (!pool) {
    pool = new Pool({
      connectionString: dbUrl,
      ssl: dbUrl.includes("localhost") || dbUrl.includes("127.0.0.1") ? false : { rejectUnauthorized: false },
      max: 5,
    });
  }
  return pool;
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

async function ensureSchemaAndSeed(p) {
  if (initialized) return;
  await p.query(`
    CREATE TABLE IF NOT EXISTS medicapp_records (
      entity TEXT NOT NULL,
      id TEXT NOT NULL,
      data JSONB NOT NULL,
      created_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (entity, id)
    );
    CREATE INDEX IF NOT EXISTS idx_medicapp_records_entity ON medicapp_records (entity);
  `);

  const { rows } = await p.query(
    `SELECT COUNT(*)::int AS cnt FROM medicapp_records WHERE entity = 'User'`
  );
  if ((rows[0]?.cnt ?? 0) === 0) {
    const now = new Date().toISOString();
    const seed = [
      [
        "Centro",
        "centro-demo-1",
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
          fecha_alta: now.slice(0, 10),
          mensualidad: 59,
          demo_codigo: "clinica-demo",
          demo_activo: true,
          created_date: now,
        },
      ],
      [
        "User",
        "local-admin",
        {
          id: "local-admin",
          email: "admin@medicapp.local",
          password: "admin123",
          full_name: "Propietario MedicApp",
          role: "admin",
          cargo: "Administrador",
          centro_id: "",
          created_date: now,
        },
      ],
      [
        "User",
        "demo-clinica-admin",
        {
          id: "demo-clinica-admin",
          email: "clinica@demo.com",
          password: "demo123",
          full_name: "Dra. Valeria Mendoza",
          role: "user",
          cargo: "Administrador",
          centro_id: "centro-demo-1",
          created_date: now,
        },
      ],
      [
        "User",
        "demo-clinica-doc",
        {
          id: "demo-clinica-doc",
          email: "doctor@demo.com",
          password: "demo123",
          full_name: "Dr. Carlos Rivas",
          role: "user",
          cargo: "Médico",
          mpps: "MPPS 90421",
          centro_id: "centro-demo-1",
          created_date: now,
        },
      ],
      [
        "User",
        "demo-clinica-rec",
        {
          id: "demo-clinica-rec",
          email: "recepcion@demo.com",
          password: "demo123",
          full_name: "Laura Gómez",
          role: "user",
          cargo: "Recepción",
          centro_id: "centro-demo-1",
          created_date: now,
        },
      ],
      [
        "Medico",
        "med-demo-1",
        {
          id: "med-demo-1",
          centro_id: "centro-demo-1",
          nombre_completo: "Dr. Carlos Rivas",
          especialidad_principal: "Medicina General",
          colegiatura_mpps: "MPPS 90421",
          activo: true,
          created_date: now,
        },
      ],
      [
        "Paciente",
        "pac-demo-1",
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
          created_date: now,
        },
      ],
    ];

    const cie10 = [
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
    ];
    cie10.forEach(([codigo, descripcion], i) => {
      seed.push([
        "Cie10",
        `cie10_${i + 1}`,
        { id: `cie10_${i + 1}`, codigo, descripcion, created_date: now },
      ]);
    });

    const esps = ["Medicina General", "Pediatría", "Ginecología", "Cardiología", "Dermatología", "Odontología"];
    esps.forEach((nombre, i) => {
      seed.push([
        "Especialidad",
        `esp_${i + 1}`,
        { id: `esp_${i + 1}`, centro_id: "centro-demo-1", nombre, activa: true, orden: i + 1, created_date: now },
      ]);
    });

    for (const [entity, id, data] of seed) {
      await p.query(
        `INSERT INTO medicapp_records (entity, id, data, created_date, updated_date)
         VALUES ($1, $2, $3::jsonb, NOW(), NOW())
         ON CONFLICT (entity, id) DO NOTHING`,
        [entity, id, JSON.stringify(data)]
      );
    }
  }
  initialized = true;
}

async function readAll(p, entity) {
  const { rows } = await p.query(
    `SELECT data FROM medicapp_records WHERE entity = $1 ORDER BY created_date ASC`,
    [entity]
  );
  return rows.map((r) => r.data);
}

export default async function handler(req, res) {
  const dbUrl = getDbUrl();
  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      configured: Boolean(dbUrl),
      env: process.env.VERCEL_ENV || "unknown",
      hasDatabaseUrl: Boolean(process.env.DATABASE_URL),
      hasPostgresUrl: Boolean(process.env.POSTGRES_URL),
      hasPgHost: Boolean(process.env.PGHOST),
    });
  }
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const p = getPool();
  if (!p) {
    return res.status(503).json({ ok: false, configured: false, error: "DATABASE_URL not configured" });
  }

  try {
    await ensureSchemaAndSeed(p);
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const { action, entity, id, query, sort, limit, data, patch, items, groupBy, sum, identifier, password, full_name } = body;

    if (action === "ping") {
      return res.status(200).json({ ok: true, configured: true });
    }

    if (action === "login") {
      const clean = String(identifier || "").trim().toLowerCase();
      if (!clean) return res.status(400).json({ error: "Ingrese su correo o usuario." });
      const users = await readAll(p, "User");
      const user = users.find(
        (u) =>
          String(u.email || "").toLowerCase() === clean ||
          String(u.username || "").toLowerCase() === clean
      );
      if (!user) return res.status(401).json({ error: "Usuario no registrado. Verifica el correo/usuario o crea una cuenta." });
      if (user.password && password && user.password !== password) {
        return res.status(401).json({ error: "Contraseña incorrecta." });
      }
      if (user.password && !password) {
        return res.status(401).json({ error: "Ingrese su contraseña." });
      }
      return res.status(200).json({ user, access_token: `cloud_${user.id}` });
    }

    if (action === "register") {
      const clean = String(identifier || "").trim().toLowerCase();
      if (!clean) return res.status(400).json({ error: "El correo es obligatorio." });
      const users = await readAll(p, "User");
      let user = users.find((u) => String(u.email || "").toLowerCase() === clean);
      if (!user) {
        const now = new Date().toISOString();
        user = {
          id: randomUUID(),
          email: clean,
          full_name: full_name || clean.split("@")[0],
          role: users.length === 0 ? "admin" : "user",
          cargo: "Administrador",
          centro_id: "",
          password: password || "Medic2026!",
          created_date: now,
          updated_date: now,
        };
        await p.query(
          `INSERT INTO medicapp_records (entity, id, data) VALUES ('User', $1, $2::jsonb)`,
          [user.id, JSON.stringify(user)]
        );
      }
      return res.status(200).json({ user, access_token: `cloud_${user.id}` });
    }

    if (!entity) return res.status(400).json({ error: "Missing entity" });

    if (action === "list") {
      const all = await readAll(p, entity);
      const sorted = sortRows(all, sort);
      const out = typeof limit === "number" ? sorted.slice(0, limit) : sorted;
      return res.status(200).json({ items: out, total: sorted.length });
    }

    if (action === "filter") {
      const all = await readAll(p, entity);
      const filtered = all.filter((r) => matchesQuery(r, query));
      const sorted = sortRows(filtered, sort);
      const out = typeof limit === "number" ? sorted.slice(0, limit) : sorted;
      return res.status(200).json({ items: out, total: sorted.length });
    }

    if (action === "get") {
      const { rows } = await p.query(
        `SELECT data FROM medicapp_records WHERE entity = $1 AND id = $2 LIMIT 1`,
        [entity, String(id)]
      );
      return res.status(200).json({ item: rows[0]?.data ?? null });
    }

    if (action === "count") {
      const all = await readAll(p, entity);
      const count = query ? all.filter((r) => matchesQuery(r, query)).length : all.length;
      return res.status(200).json({ count });
    }

    if (action === "aggregate") {
      const all = await readAll(p, entity);
      const rows = all.filter((r) => matchesQuery(r, query));
      const sumFields = Array.isArray(sum) ? sum : [];
      if (!groupBy) {
        const result = { count: rows.length };
        for (const f of sumFields) result[`sum_${f}`] = rows.reduce((a, r) => a + (Number(r?.[f]) || 0), 0);
        return res.status(200).json({ rows: [result] });
      }
      const groups = new Map();
      for (const row of rows) {
        const key = row?.[groupBy] ?? "";
        if (!groups.has(key)) {
          const entry = { [groupBy]: key, count: 0 };
          for (const f of sumFields) entry[`sum_${f}`] = 0;
          groups.set(key, entry);
        }
        const entry = groups.get(key);
        entry.count += 1;
        for (const f of sumFields) entry[`sum_${f}`] += Number(row?.[f]) || 0;
      }
      return res.status(200).json({ rows: Array.from(groups.values()) });
    }

    if (action === "create") {
      const now = new Date().toISOString();
      const record = {
        id: data?.id || randomUUID(),
        created_date: data?.created_date || now,
        updated_date: now,
        ...(data || {}),
      };
      await p.query(
        `INSERT INTO medicapp_records (entity, id, data, created_date, updated_date)
         VALUES ($1, $2, $3::jsonb, NOW(), NOW())
         ON CONFLICT (entity, id) DO UPDATE SET data = EXCLUDED.data, updated_date = NOW()`,
        [entity, record.id, JSON.stringify(record)]
      );
      return res.status(200).json({ item: record });
    }

    if (action === "bulkCreate") {
      const created = [];
      const now = new Date().toISOString();
      for (const item of items || []) {
        const record = {
          id: item?.id || randomUUID(),
          created_date: item?.created_date || now,
          updated_date: now,
          ...item,
        };
        await p.query(
          `INSERT INTO medicapp_records (entity, id, data, created_date, updated_date)
           VALUES ($1, $2, $3::jsonb, NOW(), NOW())
           ON CONFLICT (entity, id) DO UPDATE SET data = EXCLUDED.data, updated_date = NOW()`,
          [entity, record.id, JSON.stringify(record)]
        );
        created.push(record);
      }
      return res.status(200).json({ items: created });
    }

    if (action === "update") {
      const { rows } = await p.query(
        `SELECT data FROM medicapp_records WHERE entity = $1 AND id = $2 LIMIT 1`,
        [entity, String(id)]
      );
      if (!rows[0]) return res.status(200).json({ item: null });
      const updated = { ...rows[0].data, ...(patch || {}), updated_date: new Date().toISOString() };
      await p.query(
        `UPDATE medicapp_records SET data = $3::jsonb, updated_date = NOW() WHERE entity = $1 AND id = $2`,
        [entity, String(id), JSON.stringify(updated)]
      );
      return res.status(200).json({ item: updated });
    }

    if (action === "updateMany") {
      const all = await readAll(p, entity);
      let count = 0;
      const now = new Date().toISOString();
      for (const row of all) {
        if (!matchesQuery(row, query)) continue;
        count += 1;
        const updated = { ...row, ...(patch || {}), updated_date: now };
        await p.query(
          `UPDATE medicapp_records SET data = $3::jsonb, updated_date = NOW() WHERE entity = $1 AND id = $2`,
          [entity, row.id, JSON.stringify(updated)]
        );
      }
      return res.status(200).json({ count });
    }

    if (action === "delete") {
      const result = await p.query(
        `DELETE FROM medicapp_records WHERE entity = $1 AND id = $2`,
        [entity, String(id)]
      );
      return res.status(200).json({ deleted: result.rowCount > 0, id });
    }

    if (action === "deleteMany") {
      const all = await readAll(p, entity);
      let deletedCount = 0;
      for (const row of all) {
        if (!matchesQuery(row, query)) continue;
        await p.query(`DELETE FROM medicapp_records WHERE entity = $1 AND id = $2`, [entity, row.id]);
        deletedCount += 1;
      }
      return res.status(200).json({ deletedCount });
    }

    return res.status(400).json({ error: `Unknown action: ${action}` });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Database error" });
  }
}
