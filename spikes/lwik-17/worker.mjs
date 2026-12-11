const payload = "Árvíztűrő tükörfúrógép";
const release = 3;

async function digest(value) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

function key(id) {
  return `lwiki-probe/${id}.txt`;
}

async function write(env, owner) {
  const id = crypto.randomUUID();
  const hash = await digest(payload);
  await env.BUCKET.put(key(id), payload);
  try {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO probe_run (id, owner, payload, digest) VALUES (?, ?, ?, ?)")
        .bind(id, owner, payload, hash),
      env.DB.prepare("INSERT INTO probe_search (id, owner, payload) VALUES (?, ?, ?)")
        .bind(id, owner, payload),
    ]);
  } catch (error) {
    await env.BUCKET.delete(key(id));
    throw error;
  }
  return id;
}

async function verify(env, owner) {
  const record = await env.DB.prepare(
    "SELECT id, payload, digest FROM probe_run WHERE owner = ? ORDER BY created_at DESC, rowid DESC LIMIT 1",
  ).bind(owner).first();
  if (!record) return { release, run: null };
  const object = await env.BUCKET.get(key(record.id));
  const value = await object?.text();
  const searchHit = await env.DB.prepare(
    "SELECT id FROM probe_search WHERE probe_search MATCH ? AND owner = ? AND id = ?",
  ).bind("arvizturo", owner, record.id).first();
  return {
    release,
    run: record.id,
    databasePayloadMatches: record.payload === payload,
    objectPayloadMatches: value === payload,
    sha256Matches: typeof value === "string" && await digest(value) === record.digest,
    accentInsensitiveSearch: searchHit?.id === record.id,
  };
}

async function removeObject(env, owner) {
  const previous = await verify(env, owner);
  if (!previous.run) return json({ error: "no_run" }, 404);
  const objectKey = key(previous.run);
  await env.BUCKET.delete(objectKey);
  return json({ run: previous.run, objectDeleted: await env.BUCKET.head(objectKey) === null });
}

async function checkpoint(env, owner, action) {
  const { run } = await verify(env, owner);
  if (!run) return json({ error: "no_run" }, 404);
  if (action === "start") {
    // Job 2 simulates an upstream failure. The other jobs commit independently.
    await env.DB.prepare(
      "INSERT OR IGNORE INTO probe_job (run_id,job_id,state,commits) VALUES (?,1,'completed',1),(?,2,'failed',0),(?,3,'completed',1)",
    ).bind(run, run, run).run();
  }
  if (action === "resume") {
    await env.DB.prepare(
      "UPDATE probe_job SET state='completed', commits=1 WHERE run_id=? AND job_id=2 AND state='failed' AND commits=0",
    ).bind(run).run();
  }
  const jobs = await env.DB.prepare(
    "SELECT job_id,state,commits FROM probe_job WHERE run_id=? ORDER BY job_id",
  ).bind(run).all();
  return json({ release, run, jobs: jobs.results });
}

const page = `<!doctype html>
<html lang="hu">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LWiki · Tárhelypróba</title>
<main>
  <h1>LWiki · Tárhelypróba</h1>
  <p>Szintetikus rekordkal ellenőrzi a privát D1 és R2 tárhelyet.</p>
  <form method="post" action="/probe/write"><button>Próbarekord létrehozása</button></form>
  <p><a href="/probe/status">Tárolt próbarekord ellenőrzése</a></p>
  <form method="post" action="/probe/delete"><button>Próbaobjektum törlése az R2-ből</button></form>
</main>
</html>`;

export default {
  async fetch(request, env) {
    // Supplied by trusted Sites dispatch on authenticated requests.
    const identity = request.headers.get("oai-authenticated-user-id");
    const url = new URL(request.url);
    const serviceRoute = url.pathname.startsWith("/probe/service/");
    const serviceAuthorization = request.headers.get("authorization");
    const service = serviceRoute && env.PROBE_SERVICE_KEY && serviceAuthorization &&
      await digest(serviceAuthorization) === await digest(`Bearer ${env.PROBE_SERVICE_KEY}`);
    if (serviceRoute ? !service : !identity) return json({ error: "authentication_required" }, 401);
    if (request.method === "GET" && url.pathname === "/") {
      return new Response(page, { headers: {
        "content-type": "text/html;charset=utf-8",
        "cache-control": "no-store",
        "content-security-policy": "default-src 'none'; form-action 'self'; frame-ancestors 'none'",
      } });
    }
    try {
      const owner = await digest(serviceRoute ? "service:synthetic-probe" : `visitor:${identity}`);
      const path = serviceRoute ? url.pathname.replace("/probe/service/", "/probe/") : url.pathname;
      if (serviceRoute && request.method === "GET" && path === "/probe/checkpoint") {
        return await checkpoint(env, owner, "read");
      }
      if (request.method === "GET" && path === "/probe/status") {
        return json(await verify(env, owner));
      }
      if (request.method === "POST") {
        if (!serviceRoute && request.headers.get("origin") !== url.origin) {
          return json({ error: "invalid_origin" }, 403);
        }
        if (path === "/probe/write") {
          await write(env, owner);
          if (serviceRoute) return json(await verify(env, owner), 201);
          return Response.redirect(new URL("/probe/status", url), 303);
        }
        if (path === "/probe/delete") return await removeObject(env, owner);
        if (serviceRoute && ["/probe/checkpoint/start", "/probe/checkpoint/resume"].includes(path)) {
          return await checkpoint(env, owner, path.split("/").at(-1));
        }
      }
    } catch (error) {
      console.error("lwiki_spike_storage_error", error?.name);
      return json({ error: "storage_operation_failed" }, 500);
    }
    return json({ error: "not_found" }, 404);
  },
};
