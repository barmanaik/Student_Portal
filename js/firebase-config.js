const firebaseConfig = {
  apiKey: "AIzaSyD-2K04OVpXO1fjPBJYlmtE358jhaiD5xc",
  authDomain: "student-management-syste-d4e4d.firebaseapp.com",
  databaseURL: "https://student-management-syste-d4e4d-default-rtdb.firebaseio.com/",
  projectId: "student-management-syste-d4e4d",
  storageBucket: "student-management-syste-d4e4d.firebasestorage.app",
  messagingSenderId: "175211637404",
  appId: "1:175211637404:web:75ce47537f0c27a9c95b59",
  measurementId: "G-4XNQGNM0PR"
};

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.database();
const storage = firebase.storage();

/**
 * Redirects to login if not authenticated.
 * Works from both root (index.html) and pages/ subfolder.
 */
function requireAuth(callback) {
  auth.onAuthStateChanged(user => {
    if (user) {
      callback(user);
    } else {
      // Detect if we are inside pages/ subfolder
      const isInPages = window.location.pathname.includes('/pages/');
      window.location.href = isInPages ? '../index.html' : 'index.html';
    }
  });
}

async function getCurrentUserData() {
  return new Promise((resolve, reject) => {
    const user = auth.currentUser;
    if (user) {
      db.ref('users/' + user.uid).once('value').then(snap => {
        resolve({ ...snap.val(), uid: user.uid, email: user.email });
      });
    } else {
      auth.onAuthStateChanged(async u => {
        if (u) {
          const snap = await db.ref('users/' + u.uid).once('value');
          resolve({ ...snap.val(), uid: u.uid, email: u.email });
        } else {
          reject('Not authenticated');
        }
      });
    }
  });
}
