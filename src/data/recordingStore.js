const DATABASE_NAME = 'signspeak-dynamic-gesture-studio'
const DATABASE_VERSION = 1
const STORE_NAME = 'recordings'

let databasePromise

function openDatabase() {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('IndexedDB is not available in this browser.'))
  if (databasePromise) return databasePromise

  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION)
    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(STORE_NAME, { keyPath: 'id' })
        store.createIndex('createdAt', 'createdAt', { unique: false })
      }
    }
    request.onsuccess = () => {
      const database = request.result
      database.onversionchange = () => database.close()
      resolve(database)
    }
    request.onerror = () => reject(request.error || new Error('Could not open the local recording database.'))
    request.onblocked = () => reject(new Error('The recording database is blocked by another open SignSpeak tab. Close the other tab and retry.'))
  }).catch((error) => {
    databasePromise = null
    throw error
  })

  return databasePromise
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('Local recording database request failed.'))
  })
}

export async function listRecordings() {
  const database = await openDatabase()
  const transaction = database.transaction(STORE_NAME, 'readonly')
  const rows = await requestResult(transaction.objectStore(STORE_NAME).getAll())
  return rows.sort((a, b) => b.createdAt - a.createdAt)
}

export async function saveRecordings(recordings) {
  const database = await openDatabase()
  const transaction = database.transaction(STORE_NAME, 'readwrite')
  const done = new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error || new Error('Could not save recordings locally.'))
    transaction.onabort = () => reject(transaction.error || new Error('Local recording save was cancelled.'))
  })
  const store = transaction.objectStore(STORE_NAME)
  recordings.forEach((recording) => store.put(recording))
  await done
  return recordings
}

export async function saveRecording(recording) {
  await saveRecordings([recording])
  return recording
}

export async function deleteRecording(id) {
  const database = await openDatabase()
  const transaction = database.transaction(STORE_NAME, 'readwrite')
  const done = new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error || new Error('Could not delete the local recording.'))
    transaction.onabort = () => reject(transaction.error || new Error('Local recording deletion was cancelled.'))
  })
  transaction.objectStore(STORE_NAME).delete(id)
  await done
}
