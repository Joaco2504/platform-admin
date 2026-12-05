import "server-only";
import {
  cert,
  getApps,
  initializeApp,
  type App as FirebaseAdminApp,
} from "firebase-admin/app";
import { getMessaging, type Messaging } from "firebase-admin/messaging";

export interface FirebaseAppInput {
  id: string;
  config?: Record<string, unknown> | null;
}

export interface FirebaseAppConfigStatus {
  appId: string;
  firebaseKey: string;
  configured: boolean;
  missingVars: string[];
}

interface FirebaseEnvCredentials {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

const TAXIYA_APP_IDS = new Set(["taxiya_pasajeros", "taxiya_conductores"]);

export function normalizeFirebaseKey(rawKey: string): string {
  return rawKey
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/**
 * Resuelve la clave del proyecto Firebase para una aplicación.
 * Prioriza `core.apps.config.firebase_key`; si falta, aplica respaldo
 * (`TAXIYA` para las apps de TaxiYa, o el propio `app_id` en mayúsculas).
 */
export function resolveFirebaseKeyForApp(app: FirebaseAppInput): string {
  const rawConfigKey =
    app.config && typeof app.config === "object"
      ? (app.config as Record<string, unknown>).firebase_key
      : undefined;

  if (typeof rawConfigKey === "string" && rawConfigKey.trim().length > 0) {
    const normalized = normalizeFirebaseKey(rawConfigKey);
    if (normalized.length > 0) {
      return normalized;
    }
  }

  if (TAXIYA_APP_IDS.has(app.id)) {
    return "TAXIYA";
  }

  return normalizeFirebaseKey(app.id);
}

export function getFirebaseEnvVarNames(firebaseKey: string): {
  projectIdVar: string;
  clientEmailVar: string;
  privateKeyVar: string;
} {
  const normalized = normalizeFirebaseKey(firebaseKey);
  return {
    projectIdVar: `FIREBASE_${normalized}_PROJECT_ID`,
    clientEmailVar: `FIREBASE_${normalized}_CLIENT_EMAIL`,
    privateKeyVar: `FIREBASE_${normalized}_PRIVATE_KEY`,
  };
}

function stripOuterQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

/**
 * Normaliza la clave privada PEM proveniente de `.env` o variables de entorno
 * (quita comillas envolventes accidentales y convierte `\\n` o `\n` literales en saltos reales).
 */
export function normalizeFirebasePrivateKey(rawPrivateKey: string): string {
  return stripOuterQuotes(rawPrivateKey)
    .replace(/\\\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\r\n/g, "\n")
    .trim();
}

function readFirebaseCredentialsForKey(firebaseKey: string): {
  credentials: FirebaseEnvCredentials | null;
  missingVars: string[];
} {
  const { projectIdVar, clientEmailVar, privateKeyVar } =
    getFirebaseEnvVarNames(firebaseKey);

  const rawProjectId = process.env[projectIdVar];
  const rawClientEmail = process.env[clientEmailVar];
  const rawPrivateKey = process.env[privateKeyVar];

  const projectId = rawProjectId ? stripOuterQuotes(rawProjectId) : "";
  const clientEmail = rawClientEmail ? stripOuterQuotes(rawClientEmail) : "";
  const privateKey = rawPrivateKey
    ? normalizeFirebasePrivateKey(rawPrivateKey)
    : "";

  const missingVars: string[] = [];
  if (!projectId) missingVars.push(projectIdVar);
  if (!clientEmail) missingVars.push(clientEmailVar);
  if (!privateKey) missingVars.push(privateKeyVar);

  if (missingVars.length > 0) {
    return { credentials: null, missingVars };
  }

  return {
    credentials: { projectId, clientEmail, privateKey },
    missingVars: [],
  };
}

/**
 * Devuelve para cada `app_id` su `firebaseKey` y si las 3 variables de entorno
 * correspondientes están cargadas en el servidor, sin exponer valores ni secretos.
 */
export function getFirebaseConfigStatus(
  apps: FirebaseAppInput[]
): FirebaseAppConfigStatus[] {
  return apps.map((app) => {
    const firebaseKey = resolveFirebaseKeyForApp(app);
    const { credentials, missingVars } =
      readFirebaseCredentialsForKey(firebaseKey);

    return {
      appId: app.id,
      firebaseKey,
      configured: credentials !== null,
      missingVars,
    };
  });
}

export function isFirebaseKeyConfigured(firebaseKey: string): boolean {
  const normalized = normalizeFirebaseKey(firebaseKey);
  if (!normalized) return false;
  return readFirebaseCredentialsForKey(normalized).credentials !== null;
}

function getOrInitFirebaseApp(firebaseKey: string): FirebaseAdminApp {
  const normalized = normalizeFirebaseKey(firebaseKey);
  if (!normalized) {
    throw new Error("La clave de proyecto Firebase no es válida.");
  }

  const existing = getApps().find((app) => app.name === normalized);
  if (existing) {
    return existing;
  }

  const { credentials, missingVars } =
    readFirebaseCredentialsForKey(normalized);

  if (!credentials) {
    throw new Error(
      `Faltan credenciales de Firebase para ${normalized}: ${missingVars.join(", ")}.`
    );
  }

  return initializeApp(
    {
      credential: cert({
        projectId: credentials.projectId,
        clientEmail: credentials.clientEmail,
        privateKey: credentials.privateKey,
      }),
    },
    normalized
  );
}

/**
 * Devuelve la instancia `Messaging` de `firebase-admin` para el proyecto indicado
 * o lanza un error claro si faltan sus credenciales en el entorno.
 */
export function getFirebaseMessagingForKey(firebaseKey: string): Messaging {
  const app = getOrInitFirebaseApp(firebaseKey);
  return getMessaging(app);
}
