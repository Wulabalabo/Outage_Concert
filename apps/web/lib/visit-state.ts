const VISIT_KEY = "outage_chronicles_has_visited";

export function getHasVisited(storage: Storage = window.localStorage) {
  return storage.getItem(VISIT_KEY) === "1";
}

export function markVisited(storage: Storage = window.localStorage) {
  storage.setItem(VISIT_KEY, "1");
}
