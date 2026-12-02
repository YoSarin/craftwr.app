(() => {
  const databaseName = "craftwr-app-designs";
  const databaseVersion = 1;
  const metadataStoreName = "designs";
  const dataStoreName = "designData";

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        const error = new Error("IndexedDB is not available in this browser.");
        error.name = "NotSupportedError";
        reject(error);
        return;
      }

      let settled = false;
      const fail = error => {
        if (settled) return;
        settled = true;
        reject(error);
      };
      const request = window.indexedDB.open(databaseName, databaseVersion);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(metadataStoreName)) {
          database.createObjectStore(metadataStoreName, { keyPath: "id", autoIncrement: true });
        }
        if (!database.objectStoreNames.contains(dataStoreName)) {
          database.createObjectStore(dataStoreName, { keyPath: "id" });
        }
      };
      request.onerror = () => fail(request.error || new Error("Could not open saved designs."));
      request.onblocked = () => fail(new Error("Saved designs are blocked by another open tab."));
      request.onsuccess = () => {
        const database = request.result;
        if (settled) {
          database.close();
          return;
        }
        settled = true;
        database.onversionchange = () => database.close();
        resolve(database);
      };
    });
  }

  function transact(storeNames, mode, operation) {
    return openDatabase().then(database => new Promise((resolve, reject) => {
      let transaction;
      let value;
      let operationError;
      try {
        transaction = database.transaction(storeNames, mode);
      } catch (error) {
        database.close();
        reject(error);
        return;
      }

      transaction.oncomplete = () => {
        database.close();
        resolve(value);
      };
      transaction.onerror = () => {
        database.close();
        reject(operationError || transaction.error || new Error("Saved design transaction failed."));
      };
      transaction.onabort = () => {
        database.close();
        reject(operationError || transaction.error || new Error("Saved design transaction was aborted."));
      };

      const abort = error => {
        operationError = error;
        transaction.abort();
      };
      try {
        operation(transaction, result => { value = result; }, abort);
      } catch (error) {
        abort(error);
      }
    }));
  }

  function list() {
    return transact([metadataStoreName], "readonly", (transaction, setResult) => {
      const request = transaction.objectStore(metadataStoreName).getAll();
      request.onsuccess = () => setResult(request.result
        .map(({ id, name, createdAt, updatedAt }) => ({ id, name, createdAt, updatedAt }))
        .sort((left, right) => right.updatedAt - left.updatedAt));
    });
  }

  function load(id) {
    return transact([metadataStoreName, dataStoreName], "readonly", (transaction, setResult) => {
      const metadataRequest = transaction.objectStore(metadataStoreName).get(id);
      const dataRequest = transaction.objectStore(dataStoreName).get(id);
      let metadata;
      let data;
      let metadataLoaded = false;
      let dataLoaded = false;
      const finish = () => {
        if (!metadataLoaded || !dataLoaded) return;
        setResult(metadata && data ? { ...metadata, data: data.value } : null);
      };
      metadataRequest.onsuccess = () => {
        metadata = metadataRequest.result;
        metadataLoaded = true;
        finish();
      };
      dataRequest.onsuccess = () => {
        data = dataRequest.result;
        dataLoaded = true;
        finish();
      };
    });
  }

  function save(id, name, data) {
    return transact([metadataStoreName, dataStoreName], "readwrite", (transaction, setResult, abort) => {
      const metadataStore = transaction.objectStore(metadataStoreName);
      const dataStore = transaction.objectStore(dataStoreName);
      const now = Date.now();

      if (id === null || id === undefined) {
        const metadata = { name, createdAt: now, updatedAt: now };
        const request = metadataStore.add(metadata);
        request.onsuccess = () => {
          const savedId = request.result;
          dataStore.put({ id: savedId, value: data });
          setResult({ id: savedId, ...metadata });
        };
        return;
      }

      const request = metadataStore.get(id);
      request.onsuccess = () => {
        if (!request.result) {
          const error = new Error("The saved design no longer exists.");
          error.name = "NotFoundError";
          abort(error);
          return;
        }
        const metadata = { ...request.result, name, updatedAt: now };
        metadataStore.put(metadata);
        dataStore.put({ id, value: data });
        setResult(metadata);
      };
    });
  }

  function remove(id) {
    return transact([metadataStoreName, dataStoreName], "readwrite", transaction => {
      transaction.objectStore(metadataStoreName).delete(id);
      transaction.objectStore(dataStoreName).delete(id);
    });
  }

  window.CraftWrDesignStorage = Object.freeze({ list, load, remove, save });
})();
