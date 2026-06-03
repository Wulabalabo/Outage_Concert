const VISIT_KEY = "outage_chronicles_has_visited";

function getVisitStorage(storage?: Storage) {
  if (storage) {
    return storage;
  }

  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function getHasVisited(storage?: Storage) {
  try {
    return getVisitStorage(storage)?.getItem(VISIT_KEY) === "1";
  } catch {
    return false;
  }
}

export function markVisited(storage?: Storage) {
  try {
    getVisitStorage(storage)?.setItem(VISIT_KEY, "1");
  } catch {
    // Browser storage may be disabled or unavailable.
  }
}
