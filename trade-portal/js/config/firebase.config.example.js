/**
 * Firebase web configuration example (public client config only).
 *
 * SETUP (live mode):
 * 1. Create a Firebase project with Authentication (Email/Password),
 *    Cloud Firestore, and Storage.
 * 2. Copy this file to firebase.config.js (gitignored).
 * 3. Replace placeholder values with your project's web app config.
 * 4. Deploy firebase/firestore.rules and firebase/storage.rules.
 * 5. Reload the app: it automatically uses live Firebase when all values are filled.
 *
 * SECURITY: Never place Firebase Admin SDK credentials, service-account JSON,
 * database secrets, or private keys in frontend files. Client config values are
 * public identifiers; security is enforced by Firebase Security Rules.
 *
 * DEMO MODE: If this file is absent or contains placeholders, TradePort runs in
 * clearly labeled Demo Mode with fictional sample data stored in this browser.
 */
export const FIREBASE_CONFIG = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_PROJECT.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT.appspot.com',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID'
};

export const FIREBASE_READY = false;
