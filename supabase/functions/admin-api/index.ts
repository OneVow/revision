const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const encoder = new TextEncoder();
const sessionLifetimeSeconds = 8 * 60 * 60;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function constantTimeEqual(left: string, right: string): boolean {
  const leftBytes = encoder.encode(left);
  const rightBytes = encoder.encode(right);
  let difference = leftBytes.length ^ rightBytes.length;
  const length = Math.max(leftBytes.length, rightBytes.length);
  for (let index = 0; index < length; index++) {
    difference |= (leftBytes[index] ?? 0) ^ (rightBytes[index] ?? 0);
  }
  return difference === 0;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array {
  const base64 = value.replaceAll("-", "+").replaceAll("_", "/");
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

async function getSigningKey(): Promise<CryptoKey> {
  const secret = Deno.env.get("ADMIN_SESSION_SECRET") ?? "";
  if (encoder.encode(secret).length < 32) {
    throw new Error("ADMIN_SESSION_SECRET must contain at least 32 bytes.");
  }
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

async function createSession(username: string): Promise<string> {
  const payload = toBase64Url(encoder.encode(JSON.stringify({
    username,
    expiresAt: Math.floor(Date.now() / 1000) + sessionLifetimeSeconds,
  })));
  const signature = await crypto.subtle.sign("HMAC", await getSigningKey(), encoder.encode(payload));
  return `${payload}.${toBase64Url(new Uint8Array(signature))}`;
}

async function verifySession(token: string): Promise<boolean> {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  try {
    const key = await getSigningKey();
    const signatureIsValid = await crypto.subtle.verify(
      "HMAC",
      key,
      fromBase64Url(parts[1]),
      encoder.encode(parts[0]),
    );
    if (!signatureIsValid) return false;
    const claims = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[0])));
    return claims.username === (Deno.env.get("ADMIN_USERNAME") ?? "").trim()
      && Number.isInteger(claims.expiresAt)
      && claims.expiresAt > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

function validText(value: unknown, maxLength: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maxLength;
}

Deno.serve(async request => {
  if (request.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "Méthode non autorisée." }, 405);
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Requête invalide." }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonResponse({ error: "Requête invalide." }, 400);
  }

  const configuredUsername = (Deno.env.get("ADMIN_USERNAME") ?? "").trim();
  const configuredPassword = Deno.env.get("ADMIN_PASSWORD") ?? "";
  if (!configuredUsername || encoder.encode(configuredPassword).length < 24) {
    console.error("ADMIN_USERNAME must be configured with an ADMIN_PASSWORD of at least 24 bytes.");
    return jsonResponse({ error: "L’administration n’est pas encore configurée." }, 503);
  }

  if (body.action === "login") {
    if (!validText(body.username, 100) || typeof body.password !== "string" || body.password.length > 1024) {
      return jsonResponse({ error: "Identifiant ou mot de passe incorrect." }, 401);
    }
    if (!constantTimeEqual(body.username.trim(), configuredUsername)
      || !constantTimeEqual(body.password, configuredPassword)) {
      return jsonResponse({ error: "Identifiant ou mot de passe incorrect." }, 401);
    }
    try {
      return jsonResponse({ token: await createSession(configuredUsername) });
    } catch (error) {
      console.error("Could not create an admin session.", error);
      return jsonResponse({ error: "La connexion admin est indisponible." }, 500);
    }
  }

  if (body.action !== "add-question") {
    return jsonResponse({ error: "Action inconnue." }, 400);
  }

  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token || !(await verifySession(token))) {
    return jsonResponse({ error: "Session expirée. Reconnectez-vous." }, 401);
  }

  const question = body.question as Record<string, unknown> | undefined;
  if (
    !question
    || !validText(question.year, 120)
    || !validText(question.tag, 120)
    || !validText(question.question, 5000)
    || !validText(question.answer, 10000)
    || (question.visual !== undefined && (typeof question.visual !== "string" || question.visual.length > 2000))
  ) {
    return jsonResponse({ error: "Les champs de la question sont invalides." }, 400);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceRoleKey) {
    console.error("Supabase function environment is missing its URL or service role key.");
    return jsonResponse({ error: "Le service d’enregistrement n’est pas configuré." }, 503);
  }

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/custom_questions?select=id,year,tag,question,answer,visual`, {
      method: "POST",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({
        year: question.year.trim(),
        tag: question.tag.trim(),
        question: question.question.trim(),
        answer: question.answer.trim(),
        visual: typeof question.visual === "string" ? question.visual.trim() : "",
      }),
    });
    if (!response.ok) {
      console.error("Question insert failed.", response.status, (await response.text()).slice(0, 1000));
      return jsonResponse({ error: "Supabase n’a pas pu enregistrer la question." }, 500);
    }
    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length !== 1) {
      console.error("Supabase returned an unexpected insert response.");
      return jsonResponse({ error: "Supabase n’a pas confirmé l’enregistrement." }, 500);
    }
    return jsonResponse({ question: rows[0] }, 201);
  } catch (error) {
    console.error("Question insert request failed.", error);
    return jsonResponse({ error: "Impossible de joindre Supabase." }, 502);
  }
});
