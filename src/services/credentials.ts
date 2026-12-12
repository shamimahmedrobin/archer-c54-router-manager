import * as SecureStore from 'expo-secure-store';

/**
 * Router admin password storage.
 *
 * The password is kept only in the device secure store (Android Keystore /
 * iOS Keychain via expo-secure-store). It is never written to AsyncStorage,
 * SQLite, logs, analytics or any cloud service, and never committed to git.
 */

const keyFor = (profileId: string) => `router-password:${profileId}`;

export async function saveRouterPassword(
  profileId: string,
  password: string,
): Promise<void> {
  if (!password) throw new Error('Password must not be empty.');
  await SecureStore.setItemAsync(keyFor(profileId), password, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function loadRouterPassword(
  profileId: string,
): Promise<string | null> {
  return SecureStore.getItemAsync(keyFor(profileId));
}

export async function hasRouterPassword(profileId: string): Promise<boolean> {
  return (await loadRouterPassword(profileId)) !== null;
}

export async function deleteRouterPassword(profileId: string): Promise<void> {
  await SecureStore.deleteItemAsync(keyFor(profileId));
}
