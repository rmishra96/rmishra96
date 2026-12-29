export const readSessionStorageJson = (key: string): unknown => {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const storedValue = window.sessionStorage.getItem(key);
    return storedValue === null ? null : JSON.parse(storedValue);
  } catch (error) {
    console.warn(`Unable to read GitHub API session data for "${key}".`, error);
    return null;
  }
};

export const writeSessionStorageJson = (key: string, value: unknown): void => {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Unable to save GitHub API session data for "${key}".`, error);
  }
};
