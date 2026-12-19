import type { VaultCategory, VaultFileRecord, VaultPageType } from '../types/vault';

const DB_NAME = 'ridge_file_vault_db';
const DB_VERSION = 1;
const STORE_CATEGORIES = 'categories';
const STORE_FILES = 'files';

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_CATEGORIES)) {
        const catStore = db.createObjectStore(STORE_CATEGORIES, { keyPath: 'id' });
        catStore.createIndex('pageType', 'pageType', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_FILES)) {
        const fileStore = db.createObjectStore(STORE_FILES, { keyPath: 'id' });
        fileStore.createIndex('categoryId', 'categoryId', { unique: false });
        fileStore.createIndex('pageType', 'pageType', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Failed to open File Vault database.'));
  });
}

function runTx<T>(
  storeNames: string | string[],
  mode: IDBTransactionMode,
  executor: (tx: IDBTransaction) => Promise<T> | T
): Promise<T> {
  return openVaultDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeNames, mode);
        let result: T;

        tx.oncomplete = () => {
          db.close();
          resolve(result);
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error('Database transaction failed.'));
        };
        tx.onabort = () => {
          db.close();
          reject(tx.error ?? new Error('Database transaction aborted.'));
        };

        Promise.resolve(executor(tx))
          .then((val) => {
            result = val;
          })
          .catch((err) => {
            try {
              tx.abort();
            } catch {
              // ignore abort error
            }
            reject(err);
          });
      })
  );
}

function reqToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed.'));
  });
}

export async function loadAllVaultData(): Promise<{
  categories: VaultCategory[];
  files: VaultFileRecord[];
}> {
  return runTx([STORE_CATEGORIES, STORE_FILES], 'readonly', async (tx) => {
    const catStore = tx.objectStore(STORE_CATEGORIES);
    const fileStore = tx.objectStore(STORE_FILES);
    const [categories, files] = await Promise.all([
      reqToPromise(catStore.getAll() as IDBRequest<VaultCategory[]>),
      reqToPromise(fileStore.getAll() as IDBRequest<VaultFileRecord[]>),
    ]);

    categories.sort((a, b) => {
      const ao = a.sortOrder ?? Number.POSITIVE_INFINITY;
      const bo = b.sortOrder ?? Number.POSITIVE_INFINITY;
      if (ao !== bo) return ao - bo;
      return a.createdAt.localeCompare(b.createdAt);
    });
    files.sort((a, b) => {
      const ao = a.sortOrder ?? Number.POSITIVE_INFINITY;
      const bo = b.sortOrder ?? Number.POSITIVE_INFINITY;
      if (ao !== bo) return ao - bo;
      return b.createdAt.localeCompare(a.createdAt);
    });

    return { categories, files };
  });
}

export async function saveCategory(category: VaultCategory): Promise<void> {
  return runTx(STORE_CATEGORIES, 'readwrite', async (tx) => {
    const store = tx.objectStore(STORE_CATEGORIES);
    await reqToPromise(store.put(category));
  });
}

export async function saveCategoriesBatch(categories: VaultCategory[]): Promise<void> {
  if (categories.length === 0) return;
  return runTx(STORE_CATEGORIES, 'readwrite', async (tx) => {
    const store = tx.objectStore(STORE_CATEGORIES);
    await Promise.all(categories.map((category) => reqToPromise(store.put(category))));
  });
}

export async function deleteCategoryAndFiles(categoryId: string): Promise<void> {
  return runTx([STORE_CATEGORIES, STORE_FILES], 'readwrite', async (tx) => {
    const catStore = tx.objectStore(STORE_CATEGORIES);
    const fileStore = tx.objectStore(STORE_FILES);

    await reqToPromise(catStore.delete(categoryId));

    const index = fileStore.index('categoryId');
    const matchingKeys = await reqToPromise(index.getAllKeys(categoryId));
    await Promise.all(matchingKeys.map((key) => reqToPromise(fileStore.delete(key))));
  });
}

export async function saveFiles(files: VaultFileRecord[]): Promise<void> {
  if (files.length === 0) return;
  return runTx(STORE_FILES, 'readwrite', async (tx) => {
    const store = tx.objectStore(STORE_FILES);
    await Promise.all(files.map((file) => reqToPromise(store.put(file))));
  });
}

export async function updateFileRecord(file: VaultFileRecord): Promise<void> {
  return runTx(STORE_FILES, 'readwrite', async (tx) => {
    const store = tx.objectStore(STORE_FILES);
    await reqToPromise(store.put(file));
  });
}

export async function deleteFileById(fileId: string): Promise<void> {
  return runTx(STORE_FILES, 'readwrite', async (tx) => {
    const store = tx.objectStore(STORE_FILES);
    await reqToPromise(store.delete(fileId));
  });
}

export async function seedDefaultCategoriesIfEmpty(
  existingCategories: VaultCategory[]
): Promise<VaultCategory[]> {
  if (existingCategories.length > 0) return existingCategories;

  const now = new Date().toISOString();
  const defaults: Array<{ pageType: VaultPageType; name: string }> = [
    { pageType: 'excel', name: 'General Spreadsheets' },
    { pageType: 'json', name: 'General Configs' },
    { pageType: 'md', name: 'General Notes' },
    { pageType: 'text', name: 'General Text' },
  ];

  const created: VaultCategory[] = defaults.map((item, idx) => ({
    id: `cat_default_${item.pageType}_${Date.now()}_${idx}`,
    pageType: item.pageType,
    name: item.name,
    createdAt: new Date(Date.now() + idx).toISOString(),
    updatedAt: now,
  }));

  await runTx(STORE_CATEGORIES, 'readwrite', async (tx) => {
    const store = tx.objectStore(STORE_CATEGORIES);
    await Promise.all(created.map((c) => reqToPromise(store.put(c))));
  });

  return created;
}
