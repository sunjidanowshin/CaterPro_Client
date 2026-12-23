import "server-only";

import { MongoClient } from "mongodb";

const globalForMongo = globalThis;

function getDatabaseName(uri) {
  const connectionString = typeof uri === "string" ? uri.trim() : "";
  const schemeMatch = /^mongodb(?:\+srv)?:\/\//i.exec(connectionString);

  if (!schemeMatch) {
    throw new Error(
      "MONGODB_URI must start with mongodb:// or mongodb+srv://",
    );
  }

  const withoutQuery = connectionString.split("?")[0];
  const authorityAndPath = withoutQuery.slice(schemeMatch[0].length);
  const pathIndex = authorityAndPath.indexOf("/");
  const rawDatabaseName =
    pathIndex === -1 ? "" : authorityAndPath.slice(pathIndex + 1);

  if (!rawDatabaseName) {
    throw new Error("MONGODB_URI must include a database name in its path");
  }

  let databaseName;

  try {
    databaseName = decodeURIComponent(rawDatabaseName);
  } catch {
    throw new Error("MONGODB_URI contains an invalid database name");
  }

  if (!databaseName) {
    throw new Error("MONGODB_URI must include a database name in its path");
  }

  return databaseName;
}

// Better Auth creates schema indexes lazily on operations. Indexes should be
// managed outside request handling, so the auth adapter receives a view of the
// shared database where runtime index creation is a no-op.
function withoutRuntimeIndexCreation(db) {
  return new Proxy(db, {
    get(target, property, receiver) {
      if (property === "collection") {
        return (name, options) => {
          const collection = target.collection(name, options);

          return new Proxy(collection, {
            get(collectionTarget, collectionProperty, collectionReceiver) {
              if (
                collectionProperty === "createIndex" ||
                collectionProperty === "createIndexes"
              ) {
                return async () => null;
              }

              const value = Reflect.get(
                collectionTarget,
                collectionProperty,
                collectionReceiver,
              );

              return typeof value === "function"
                ? value.bind(collectionTarget)
                : value;
            },
          });
        };
      }

      const value = Reflect.get(target, property, receiver);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

export function getAuthMongoDb() {
  const cache =
    globalForMongo.__caterproMongo ||
    (globalForMongo.__caterproMongo = {
      client: null,
      db: null,
      authDb: null,
    });

  if (!cache.client || !cache.db) {
    const mongoUri = (process.env.MONGODB_URI || "").trim();

    if (!mongoUri) {
      throw new Error("MONGODB_URI is missing. Add it to .env.local.");
    }

    const client = new MongoClient(mongoUri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 10000,
    });

    cache.client = client;
    cache.db = client.db(getDatabaseName(mongoUri));
    cache.authDb = null;
  }

  if (!cache.authDb) {
    cache.authDb = withoutRuntimeIndexCreation(cache.db);
  }

  return cache.authDb;
}
