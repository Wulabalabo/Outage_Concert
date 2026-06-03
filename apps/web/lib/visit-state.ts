const VISIT_KEY = "outage_chronicles_has_visited";

function getVisitStorage(storage?: Storage) {
  if (storage) {
    return storage;
  }

  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage;
}

export function getHasVisited(storage?: Storage) {
  return getVisitStorage(storage)?.getItem(VISIT_KEY) === "1";
}

export function markVisited(storage?: Storage) {
  getVisitStorage(storage)?.setItem(VISIT_KEY, "1");
}
