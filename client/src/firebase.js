import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBBYfmc8Fe8vqviLSqsQPoLNWV8XK1po7s",
  authDomain: "starparth-f6e16.firebaseapp.com",
  projectId: "starparth-f6e16",
  storageBucket: "starparth-f6e16.firebasestorage.app",
  messagingSenderId: "639745034669",
  appId: "1:639745034669:web:8e71d9b2cbb1f4190fb924",
  measurementId: "G-PLGCVSH9D0"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };
