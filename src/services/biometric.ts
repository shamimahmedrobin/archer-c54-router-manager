import * as LocalAuthentication from 'expo-local-authentication';

/**
 * Biometric / device-credential gate for opening the app and for confirming
 * high-risk router changes (feature 1).
 *
 * If the device has no biometric hardware or nothing enrolled, the gate
 * reports `available: false` and the UI falls back to the app PIN flow
 * instead of silently letting the user through.
 */

export interface BiometricAvailability {
  available: boolean;
  enrolled: boolean;
  kinds: LocalAuthentication.AuthenticationType[];
}

export async function biometricAvailability(): Promise<BiometricAvailability> {
  const [hasHardware, enrolled, kinds] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
    LocalAuthentication.supportedAuthenticationTypesAsync(),
  ]);
  return { available: hasHardware && enrolled, enrolled, kinds };
}

export async function authenticate(
  promptMessage: string,
): Promise<{ success: boolean; error?: string }> {
  const { available } = await biometricAvailability();
  if (!available) {
    return { success: false, error: 'biometric-unavailable' };
  }
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage,
    cancelLabel: 'Cancel',
    disableDeviceFallback: false,
  });
  return result.success
    ? { success: true }
    : { success: false, error: result.error };
}
