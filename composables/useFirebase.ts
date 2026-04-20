export const useFirebase = () => {
  const { $firebaseApp, $auth, $db } = useNuxtApp()
  return { app: $firebaseApp, auth: $auth, db: $db }
}
