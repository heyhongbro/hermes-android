import Constants from 'expo-constants'

/** The build's version, reported to the backend in `client.capabilities`. */
export const APP_VERSION = Constants.expoConfig?.version ?? '0.0.0'
